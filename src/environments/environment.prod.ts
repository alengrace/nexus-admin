/**
 * Production settings (`ng build`). Swapped in for environment.ts via fileReplacements in angular.json.
 * Set apiUrl to your deployed API, and add this site's origin to the API's Cors:Origins setting.
 */
export const environment = {
  production: true,
  apiUrl: 'http://localhost:5080/api',
};
