// app/static/js/store.js

const { reactive } = Vue;

const store = reactive({
    user: null,
    loading: false,
    
    get isLoggedIn() {
        return this.user !== null;
    },
    
    get isGuest() { return this.user?.role === 0; },
    
    get hasRoom() {
        return this.user?.hotel !== null && this.user?.hotel !== undefined;
    },
    
    setUser(user) {
        this.user = user;
    },
    
    async fetchUser() {
        try {
            const { user } = await api.get('/user/info');
            this.setUser(user);
            return true;
        } catch (e) {
            if (e.status !== 401) throw e;
            this.setUser(null);
            return false;
        }
    },

    async logout() {
        await api.post('/logout', {});
        this.setUser(null);
    }
});
