import { businessProfile, externalDestinations } from './business-profile';

export const stores = [
  {
    id: 'hung-phuoc',
    name: 'Hưng Phước 2',
    address: '33–35 Hưng Phước 2, Phú Mỹ Hưng, TP. Hồ Chí Minh',
    phone: '0765 657 635',
    call: 'tel:+84765657635',
    maps:
      'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent('NAVIDO 33-35 Hưng Phước 2, Quận 7, Hồ Chí Minh'),
    hours: null,
  },
  {
    id: 'nam-quang',
    name: 'Nam Quang 1',
    address: businessProfile.address,
    phone: businessProfile.phoneDisplay,
    call: 'tel:' + businessProfile.phoneE164,
    maps: externalDestinations.maps,
    hours: businessProfile.openingHours.timeRange,
  },
] as const;
