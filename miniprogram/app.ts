import { configureUserMode } from './services/app-environment';
import { initializeUiPreferences } from './ui-adapter/ui-preferences';
import { getUiContext } from './services/ui-context';
App({ onLaunch(options) { initializeUiPreferences(); configureUserMode(options.query); getUiContext().snapshot?.start(); } });
