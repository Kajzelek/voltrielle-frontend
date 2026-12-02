import { useEffect, useRef, useState } from 'react'
import type * as MapboxGL from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import type { Charger } from './types'

type MapboxChargeMapProps = {
  chargers: Charger[]
  language: 'pl' | 'en'
  theme: 'light' | 'dark'
}

const accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN?.trim()

export default function MapboxChargeMap({ chargers, language, theme }: MapboxChargeMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const [shouldLoadMap, setShouldLoadMap] = useState(false)
  const [mapError, setMapError] = useState(false)

  useEffect(() => {
    const element = mapContainer.current
    if (!element || !accessToken || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setShouldLoadMap(true)
        observer.disconnect()
      }
    }, { rootMargin: '180px' })

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!shouldLoadMap || !accessToken || !mapContainer.current) return

    let map: MapboxGL.Map | undefined
    let cancelled = false

    import('mapbox-gl').then(({ default: mapboxgl }) => {
      if (cancelled || !mapContainer.current) return
      map = new mapboxgl.Map({
        accessToken,
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/standard',
        center: [-0.1276, 51.5072],
        zoom: 10,
        config: { basemap: { lightPreset: theme === 'dark' ? 'night' : 'day', theme: theme === 'dark' ? 'monochrome' : 'faded' } },
        attributionControl: true,
      })
      map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
      map.on('error', () => setMapError(true))
      map.once('load', () => {
        setMapError(false)
        const bounds = new mapboxgl.LngLatBounds()
        let hasCoordinates = false

        chargers.forEach((charger) => {
          if (!Number.isFinite(charger.latitude) || !Number.isFinite(charger.longitude)) return

          const markerElement = document.createElement('button')
          markerElement.type = 'button'
          markerElement.className = 'charge-mapbox-marker'
          markerElement.setAttribute('aria-label', `${charger.name}, ${charger.powerKw} kW`)
          const markerIcon = document.createElement('span')
          markerIcon.textContent = 'ϟ'
          markerElement.append(markerIcon)

          const popupContent = document.createElement('div')
          popupContent.className = 'charge-mapbox-popup'
          const title = document.createElement('strong')
          title.textContent = charger.name
          const address = document.createElement('span')
          address.textContent = charger.location
          const power = document.createElement('b')
          power.textContent = `${charger.powerKw} kW`
          popupContent.append(title, address, power)

          new mapboxgl.Marker({ element: markerElement, anchor: 'bottom' })
            .setLngLat([charger.longitude, charger.latitude])
            .setPopup(new mapboxgl.Popup({ offset: 24, closeButton: false }).setDOMContent(popupContent))
            .addTo(map!)

          bounds.extend([charger.longitude, charger.latitude])
          hasCoordinates = true
        })

        if (hasCoordinates) map?.fitBounds(bounds, { padding: { top: 72, right: 72, bottom: 56, left: 72 }, maxZoom: 13, duration: 0 })
      })
    }).catch(() => {
      setMapError(true)
    })

    return () => {
      cancelled = true
      map?.remove()
    }
  }, [chargers, shouldLoadMap, theme])

  if (!accessToken) {
    return <div className="mapbox-missing-token" role="status">
      <span className="mapbox-placeholder-icon">⌖</span>
      <div>
        <strong>{language === 'pl' ? 'Skonfiguruj Mapbox' : 'Set up Mapbox'}</strong>
        <p>{language === 'pl' ? 'Dodaj token publiczny Mapbox do VITE_MAPBOX_ACCESS_TOKEN w pliku .env i uruchom frontend ponownie.' : 'Add your public Mapbox token to VITE_MAPBOX_ACCESS_TOKEN in .env, then restart the frontend.'}</p>
        <a href="https://account.mapbox.com/access-tokens/" target="_blank" rel="noreferrer">{language === 'pl' ? 'Otwórz panel Mapbox' : 'Open Mapbox account'} <span>↗</span></a>
      </div>
    </div>
  }

  return <div className="mapbox-frame">
    <div className="mapbox-canvas" ref={mapContainer} aria-label={language === 'pl' ? 'Mapa ładowarek' : 'Charger map'} />
    {!shouldLoadMap && <div className="mapbox-loading">{language === 'pl' ? 'Mapa załaduje się po otwarciu tej sekcji…' : 'The map will load when you open this section…'}</div>}
    {mapError && <div className="mapbox-error" role="status">{language === 'pl' ? 'Nie udało się załadować mapy Mapbox.' : 'Could not load the Mapbox map.'}</div>}
  </div>
}
