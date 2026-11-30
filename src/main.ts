import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { setLanguage, systemLanguage } from './i18n/index.svelte';
import { preventPageZoom } from './ui/preventPageZoom';

setLanguage(systemLanguage(navigator.languages));
preventPageZoom();

mount(App, { target: document.getElementById('app')! });
