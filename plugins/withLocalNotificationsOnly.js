const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = function withLocalNotificationsOnly(config) {
  return withEntitlementsPlist(config, nextConfig => {
    delete nextConfig.modResults['aps-environment'];
    return nextConfig;
  });
};
