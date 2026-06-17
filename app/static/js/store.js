// app/static/js/store.js

const { reactive, computed } = Vue;

const store = reactive({
    user: null,
    loading: false,
    
    get isLoggedIn() {
        return this.user !== null;
    },
    
    get isAdmin() {
        return this.user?.role === 10;
    },
    
    get isCleaner() {
        return this.user?.role === 1;
    },
    
    get isMedic() {
        return this.user?.role === 2;
    },
    
    get hasRoom() {
        return this.user?.hotel !== null && this.user?.hotel !== undefined;
    },
    
    setUser(user) {
        this.user = user;
    },
    
    setLoading(loading) {
        this.loading = loading;
    },
    
    async fetchUser() {
        try {
            const response = await axios.get('/api/user/info');
            const data = response.data;
            if (data.user) {
                this.setUser(data.user);
                return true;
            }
        } catch (e) {
            // 401 未登录，其他错误也视为未登录
            this.setUser(null);
        }
        return false;
    },
    
    async logout() {
        try {
            await axios.get('/api/logout');
        } catch (e) {}
        this.setUser(null);
    }
});
