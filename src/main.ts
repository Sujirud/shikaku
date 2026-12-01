import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { settings } from './persist';
import { applyPageSettings } from './ui/pageSettings';
import { preventPageZoom } from './ui/preventPageZoom';
import { setSound } from './ui/sound';

applyPageSettings(settings.read());
setSound(settings.read().sound);
preventPageZoom();

// A page saved with "Save Page As → complete" keeps the rendered markup next to this script;
// start from an empty container so the saved copy does not show the game twice.
const target = document.getElementById('app')!;
target.replaceChildren();
mount(App, { target });
