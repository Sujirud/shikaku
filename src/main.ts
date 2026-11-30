import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { setLanguage, systemLanguage } from './i18n/index.svelte';
import { preventPageZoom } from './ui/preventPageZoom';

setLanguage(systemLanguage(navigator.languages));
preventPageZoom();

// A page saved with "Save Page As → complete" keeps the rendered markup next to this script;
// start from an empty container so the saved copy does not show the game twice.
const target = document.getElementById('app')!;
target.replaceChildren();
mount(App, { target });
