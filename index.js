import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { tripSyncService } from './src/app/dependencies';

AppRegistry.registerComponent(appName, () => App);
AppRegistry.registerHeadlessTask('TripDeckBackgroundSync', () => async () => {
  await tripSyncService.sync();
});
