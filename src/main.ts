import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { setLanguage, systemLanguage } from './i18n/index.svelte';

setLanguage(systemLanguage(navigator.languages));

// iOS Safari ignores user-scalable=no, so its pinch gesture would zoom the whole page.
document.addEventListener('gesturestart', (e) => e.preventDefault());

mount(App, { target: document.getElementById('app')! });
