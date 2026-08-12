import 'leaflet'

declare module 'leaflet' {
  export interface MarkerCluster {
    getChildCount(): number
    getAllChildMarkers(): Marker[]
    getCenter(): LatLng
    getBounds(): LatLngBounds
  }

  export interface MarkerClusterGroupOptions {
    iconCreateFunction?: (cluster: MarkerCluster) => DivIcon
    chunkedLoading?: boolean
  }
}
