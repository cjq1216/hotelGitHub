import io
import unittest

from app import create_app
from app.api.model import Hotel, Service, User, db


class HotelFlows(unittest.TestCase):
    def setUp(self):
        self.app = create_app({
            'TESTING': True, 'SECRET_KEY': 'isolated-test-session',
            'SQLALCHEMY_DATABASE_URI': 'sqlite://', 'RATELIMIT_ENABLED': False,
        })
        with self.app.app_context():
            db.create_all()
            db.session.add_all([
                Hotel('A', 101), Hotel('B', 203, clean=False),
                User('前台', 'frontdesk', 'Frontdesk8', role=10),
                User('清洁', 'cleaner', 'Cleaner99', role=1),
                User('医务', 'medic', 'Medcare88', role=2),
                User('原住客', '0001', 'Resident1', '71'),
                User('新住客', '0002', 'Resident2'),
            ])
            db.session.commit()

    def new_client(self, account=None, password=None):
        client = self.app.test_client()
        if account:
            response = self.send(client, 'POST', '/api/login', {'id_card': account, 'password': password})
            self.assertEqual(response.status_code, 200, response.get_json())
        return client

    def send(self, client, method, path, json=None, **kwargs):
        token = client.get('/api/csrf').get_json()['csrf_token']
        return client.open(path, method=method, json=json, headers={'X-CSRFToken': token}, **kwargs)

    def test_checkout_cleaning_reassignment_and_service_ownership(self):
        guest = self.new_client('0001', 'Resident1')
        cleaner = self.new_client('cleaner', 'Cleaner99')
        medic = self.new_client('medic', 'Medcare88')
        next_guest = self.new_client('0002', 'Resident2')
        self.assertEqual(self.send(guest, 'POST', '/api/check_in').get_json()['hotel']['room'], 101)
        self.assertIsNotNone(guest.get('/api/user/info').get_json()['user']['checkin_time'])
        self.assertEqual(self.send(guest, 'POST', '/api/check_in').status_code, 409)
        self.assertEqual(self.send(next_guest, 'POST', '/api/check_in').status_code, 409)
        self.assertEqual(self.send(cleaner, 'POST', '/api/cleaner/complete/1').status_code, 409)

        for service_type, content in ((1, '更换毛巾'), (2, '医疗咨询')):
            self.assertEqual(self.send(guest, 'POST', '/api/service', {'type': service_type, 'content': content}).status_code, 200)
        clean = cleaner.get('/api/service/list?type=clean').get_json()['services'][0]['id']
        medical = medic.get('/api/service/list?type=medical').get_json()['services'][0]['id']
        self.assertEqual(guest.get('/api/service/list?type=medical').status_code, 403)
        self.assertEqual(self.send(cleaner, 'POST', f'/api/finish_service/{medical}').status_code, 403)
        self.assertEqual(self.send(medic, 'POST', f'/api/service/cancel/{clean}').status_code, 403)
        self.assertEqual(self.send(cleaner, 'POST', f'/api/finish_service/{clean}').status_code, 200)

        self.assertEqual(self.send(guest, 'POST', '/api/check_out').status_code, 200)
        history = {row['id']: row for row in guest.get('/api/service/history').get_json()['services']}
        self.assertEqual((history[clean]['finish'], history[medical]['finish']), (1, 2))
        self.assertTrue(history[medical]['completed_at'])
        self.assertEqual(self.send(medic, 'POST', f'/api/finish_service_medical/{medical}').status_code, 409)
        self.assertEqual(self.send(next_guest, 'POST', '/api/check_in').status_code, 409)
        self.assertEqual(self.send(cleaner, 'POST', '/api/cleaner/complete/1').status_code, 200)
        self.assertEqual(self.send(next_guest, 'POST', '/api/check_in').get_json()['hotel']['room'], 101)
        self.assertEqual(next_guest.get('/api/service/history').get_json()['services'], [])
        self.assertEqual(self.send(next_guest, 'POST', f'/api/service/cancel/{medical}').status_code, 404)

    def test_group_creation_preserves_session_and_restricts_information(self):
        grouped = self.new_client('0001', 'Resident1')
        ungrouped = self.new_client('0002', 'Resident2')
        candidate = {'name': '新团员', 'id_card': '990000200002290017', 'phone': '13900000000',
                     'password': 'Resident3', 'group_number': 999}
        self.assertEqual(ungrouped.get('/api/group/members').get_json()['members'], [])
        self.assertEqual(self.send(ungrouped, 'POST', '/api/group/members', candidate).status_code, 403)
        self.assertEqual(self.send(grouped, 'POST', '/api/group/members', candidate).status_code, 200)
        self.assertEqual(grouped.get('/api/user/info').get_json()['user']['name'], '原住客')
        peers = grouped.get('/api/group/members').get_json()['members']
        self.assertEqual([peer['name'] for peer in peers], ['原住客', '新团员'])
        self.assertEqual(set(peers[1]), {'id', 'name', 'hotel'})
        applicant = self.new_client()
        self.assertEqual(self.send(applicant, 'POST', '/api/regist', {
            **candidate, 'id_card': '990000200002290018', 'confirm_password': candidate['password'],
        }).get_json()['user']['group_number'], None)

    def test_room_assignment_and_rejected_updates_leave_consistent_state(self):
        admin = self.new_client('frontdesk', 'Frontdesk8')
        candidate = {'name': '待入住', 'id_card': '990000200002290013', 'password': 'Resident3', 'room_id': 2}
        self.assertEqual(self.send(admin, 'POST', '/api/admin/checkin', candidate).status_code, 409)
        self.assertEqual(admin.get('/api/admin/users?search=待入住').get_json()['pagination']['total'], 0)
        self.assertEqual(self.send(admin, 'PUT', '/api/admin/rooms/2', {'check': True}).status_code, 400)
        self.assertEqual(self.send(admin, 'PUT', '/api/admin/rooms/2', {'clean': True}).status_code, 200)
        result = self.send(admin, 'POST', '/api/admin/checkin', candidate).get_json()
        self.assertEqual(result['hotel'], {'block': 'B', 'room': 203})
        self.assertEqual(self.send(admin, 'PUT', f"/api/admin/users/{result['user']['id']}", {'role': 1}).status_code, 409)
        page = admin.get('/api/admin/rooms?status=occupied&per_page=1').get_json()
        self.assertEqual(page['pagination']['total'], 1)
        self.assertEqual(page['rooms'][0]['occupant']['name'], '待入住')
        self.assertEqual(admin.get('/api/admin/users?role=not-a-role').status_code, 400)

    def test_requests_need_csrf_and_bad_data_is_rejected(self):
        admin = self.new_client('frontdesk', 'Frontdesk8')
        self.assertNotIn(admin.get('/api/logout').status_code, (200, 302))
        self.assertEqual(admin.delete('/api/admin/users/5').get_json()['code'], 'csrf_failed')
        self.assertEqual(self.send(admin, 'POST', '/api/admin/notices', ['invalid']).status_code, 400)
        self.assertEqual(self.send(admin, 'POST', '/api/admin/notices', {'title': '太' * 31, 'content': '内容'}).status_code, 400)
        self.assertEqual(self.send(admin, 'PUT', '/api/admin/settings', {'registration_enabled': False}).status_code, 200)
        self.assertEqual(self.send(self.new_client(), 'POST', '/api/regist', {}).status_code, 403)
        old_token = admin.get('/api/csrf').get_json()['csrf_token']
        self.assertEqual(self.send(admin, 'POST', '/api/logout').status_code, 200)
        self.assertEqual(admin.post('/api/login', headers={'X-CSRFToken': old_token}).get_json()['code'], 'csrf_failed')
        self.assertEqual(admin.get('/api/user/info').status_code, 401)

    def test_csv_handles_quoting_and_rolls_back_duplicate_batch(self):
        admin = self.new_client('frontdesk', 'Frontdesk8')

        def upload(rows):
            source = ('\ufeff姓名,身份证号,手机号,团号,初始密码\r\n' + rows).encode('utf-8')
            return self.send(admin, 'POST', '/api/enter', data={'fileName': (io.BytesIO(source), 'list.CSV')})

        self.assertEqual(upload('"测试,甲",990000200002290016,13900000000,18,Resident1\r\n').status_code, 200)
        self.assertEqual(upload('测试乙,990000200002290015,13900000000,,Resident2\r\n'
                                '测试丙,990000200002290016,13900000000,,Resident3\r\n').status_code, 400)
        self.assertEqual(admin.get('/api/admin/users?search=测试乙').get_json()['users'], [])
        member = self.new_client('990000200002290016', 'Resident1')
        self.assertEqual(member.get('/api/user/info').get_json()['user']['name'], '测试,甲')

    def test_notice_audiences_and_history_dont_relabel_old_records(self):
        admin = self.new_client('frontdesk', 'Frontdesk8')
        guest = self.new_client('0001', 'Resident1')
        cleaner = self.new_client('cleaner', 'Cleaner99')
        for audience in range(3):
            self.assertEqual(self.send(admin, 'POST', '/api/admin/notices', {
                'title': f'公告{audience}', 'content': '内容', 'type': audience,
            }).status_code, 200)
        self.assertEqual([n['title'] for n in guest.get('/api/notices').get_json()['notices']], ['公告0'])
        self.assertEqual([n['title'] for n in cleaner.get('/api/notices').get_json()['notices']], ['公告1', '公告0'])
        self.assertEqual(self.send(guest, 'POST', '/api/check_in').status_code, 200)
        with self.app.app_context():
            db.session.add(Service(content='旧记录', type=2, hotel=db.session.get(Hotel, 1)))
            db.session.commit()
        self.assertEqual(guest.get('/api/service/history').get_json()['services'], [])
        self.assertEqual(admin.get('/api/service/history').get_json()['services'][0]['user_name'], '未记录')
        self.assertEqual(admin.get('/api/admin/stats').get_json()['stats']['today_services'], 1)
        self.assertEqual(admin.get('/api/admin/trend').get_json()['trend']['service_created'][-1], 1)


if __name__ == '__main__':
    unittest.main()
