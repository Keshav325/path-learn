export type Contact = {
  id: string;
  name: string;
  avatar: string;
  location: {
    lat: number;
    lng: number;
  };
  sharing: boolean;
};

export type MapStyle = {
  id: string;
  name: string;
  style: google.maps.MapTypeStyle[];
};
