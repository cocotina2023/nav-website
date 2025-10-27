import { createApp } from 'vue';
import App from './App.vue';
import router from './router.js';
import { setRouterInstance } from './api.js';
import './style.css';

setRouterInstance(router);

const app = createApp(App);

app.use(router);

app.mount('#app');
