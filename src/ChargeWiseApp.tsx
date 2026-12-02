import { lazy, Suspense, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { Charger } from './types'

type Reservation = { id: number; charger: Charger; userName: string; startAt: string; endAt: string; cancelled: boolean }
type FuelShare = { fuel: string; perc: number }
type EnergyPeriod = { generationmix: FuelShare[]; cleanEnergyPercent: number }
type EnergyDay = { date: string; periods: EnergyPeriod[] }
type BestWindow = { hours: number; from: string; to: string; averageCarbonIntensity: number }
type Language = 'en' | 'pl'
type Theme = 'light' | 'dark'

const MapboxChargeMap = lazy(() => import('./MapboxChargeMap'))
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') ?? ''

const copy = {
  en: {
    menu: 'MENU', explore: 'Explore map', trips: 'My trips', savedPlaces: 'Saved places', history: 'Charging history', help: 'Need a hand?', support: 'Our support team is always here for you.', getSupport: 'Get support', freeAccount: 'Free account', workspace: 'Workspace', exploreCrumb: 'Explore', network: 'Voltrielle network', eyebrow: 'POWER EVERY MILE', headline: 'Find your next', charge: 'charge.', subtitle: 'The right charging stop makes every journey better.', saved: 'Saved places', where: 'Where do you want to charge?', searchPlaceholder: 'Search a location, charger or connector', search: 'Search chargers', allLocations: 'All locations', fastCharging: 'Fast charging', anyConnector: 'Any connector', stations: 'Charging stations', stationsSubtitle: 'Chargers available in your network.', connected: 'Connected to API', connecting: 'Connecting…', offline: 'API offline', loadingChargers: 'Loading chargers…', apiError: 'Can’t reach the charging API. Start the backend and try again.', noChargers: 'No chargers match that search. Try another term.', chargerCount: 'chargers in the network', networkCharger: 'NETWORK CHARGER', maxPower: 'MAX POWER', connector: 'CONNECTOR', notListed: 'Not listed', stationNote: 'Public location and coordinates are from ESB Energy’s January 2025 London list.', mapStations: 'All network chargers', reserve: 'Reserve this charger', closeReservation: 'Close reservation', chooseCharger: 'Select a charger to view its details.', yourName: 'Your name', startTime: 'Start time', duration: 'Duration', hour: 'hour', hours: 'hours', reserveConfirm: 'Confirm reservation', reserving: 'Reserving…', fullHourError: 'Choose a start time on the hour, for example 14:00.', overlapError: 'That charger is already reserved for this time. Choose another hour.', reserveError: 'Could not create the reservation.', reserveSuccess: 'Your charger is reserved. You’ll find it in upcoming reservations below.', cancelSuccess: 'Reservation cancelled.', cancelError: 'Could not cancel this reservation.', reservationsUnavailable: 'Reservations are unavailable right now.', upcoming: 'Upcoming reservations', upcomingSubtitle: 'Your next charging stops.', noReservations: 'No upcoming reservations yet. Select a charger above to book a time.', cancel: 'Cancel', energy: 'Energy outlook', energySubtitle: 'Generation mix and lower-carbon charging times.', neso: 'NESO carbon intensity data', mix: 'Three-day energy mix', mixSubtitle: 'Clean energy share and leading sources', utc: 'UTC', energyLoading: 'Loading energy data…', energyError: 'Energy data is unavailable right now. Please try again later.', yesterday: 'Yesterday', today: 'Today', tomorrow: 'Tomorrow', cleanShare: 'clean share', mixUnavailable: 'Generation mix unavailable', greenerWindow: 'Greener charging window', chooseDuration: 'Choose how long you need to charge', chargingDuration: 'Charging duration', findingWindow: 'Finding the cleanest forecast window…', noWindow: 'No forecast window is available right now. Try again later.', bestWindow: 'BEST FORECAST WINDOW', forecastAverage: 'Average forecast', forecastNote: 'Based on forecasted carbon intensity. The forecast can change as new data arrives.', bannerTitle: 'Good things happen when you charge smarter.', bannerSubtitle: 'Join drivers saving time and money on every trip.', discover: 'Discover Voltrielle', privacy: 'Privacy', terms: 'Terms', helpCenter: 'Help center', madeForRoad: 'Made for the road', switchLanguage: 'Switch language', switchTheme: 'Switch color theme', languageName: 'English',
  },
  pl: {
    menu: 'MENU', explore: 'Mapa ładowarek', trips: 'Moje trasy', savedPlaces: 'Zapisane miejsca', history: 'Historia ładowania', help: 'Potrzebujesz pomocy?', support: 'Nasz zespół wsparcia chętnie pomoże.', getSupport: 'Skontaktuj się', freeAccount: 'Konto bezpłatne', workspace: 'Panel', exploreCrumb: 'Mapa', network: 'Sieć Voltrielle', eyebrow: 'POWER EVERY MILE', headline: 'Znajdź swoją kolejną', charge: 'stację.', subtitle: 'Dobrze dobrany postój sprawia, że każda podróż jest lepsza.', saved: 'Zapisane miejsca', where: 'Gdzie chcesz ładować?', searchPlaceholder: 'Szukaj lokalizacji, ładowarki lub złącza', search: 'Szukaj ładowarek', allLocations: 'Wszystkie lokalizacje', fastCharging: 'Szybkie ładowanie', anyConnector: 'Dowolne złącze', stations: 'Stacje ładowania', stationsSubtitle: 'Ładowarki dostępne w Twojej sieci.', connected: 'Połączono z API', connecting: 'Łączenie…', offline: 'API niedostępne', loadingChargers: 'Ładowanie listy…', apiError: 'Brak połączenia z API ładowania. Uruchom backend i spróbuj ponownie.', noChargers: 'Brak ładowarek pasujących do wyszukiwania.', chargerCount: 'ładowarek w sieci', networkCharger: 'ŁADOWARKA W SIECI', maxPower: 'MAKS. MOC', connector: 'ZŁĄCZE', notListed: 'Nie podano', stationNote: 'Lokalizacja publiczna i współrzędne pochodzą z londyńskiego zestawienia ESB Energy ze stycznia 2025 r.', mapStations: 'Wszystkie ładowarki w sieci', reserve: 'Zarezerwuj ładowarkę', closeReservation: 'Zamknij rezerwację', chooseCharger: 'Wybierz ładowarkę, aby zobaczyć szczegóły.', yourName: 'Imię i nazwisko', startTime: 'Godzina rozpoczęcia', duration: 'Czas ładowania', hour: 'godzina', hours: 'godziny', reserveConfirm: 'Potwierdź rezerwację', reserving: 'Rezerwuję…', fullHourError: 'Wybierz pełną godzinę, na przykład 14:00.', overlapError: 'Ta ładowarka jest już zarezerwowana w tym czasie. Wybierz inną godzinę.', reserveError: 'Nie udało się utworzyć rezerwacji.', reserveSuccess: 'Ładowarka zarezerwowana. Rezerwację znajdziesz poniżej.', cancelSuccess: 'Rezerwacja anulowana.', cancelError: 'Nie udało się anulować rezerwacji.', reservationsUnavailable: 'Rezerwacje są teraz niedostępne.', upcoming: 'Nadchodzące rezerwacje', upcomingSubtitle: 'Twoje kolejne postoje na ładowanie.', noReservations: 'Nie masz jeszcze rezerwacji. Wybierz ładowarkę powyżej, aby zarezerwować termin.', cancel: 'Anuluj', energy: 'Energia', energySubtitle: 'Udział źródeł energii i pory o niższej emisji.', neso: 'Dane o emisyjności NESO', mix: 'Miks energii z trzech dni', mixSubtitle: 'Udział czystej energii i główne źródła', utc: 'UTC', energyLoading: 'Ładowanie danych o energii…', energyError: 'Dane o energii są teraz niedostępne. Spróbuj ponownie później.', yesterday: 'Wczoraj', today: 'Dziś', tomorrow: 'Jutro', cleanShare: 'czystej energii', mixUnavailable: 'Miks energii niedostępny', greenerWindow: 'Lepsza pora na ładowanie', chooseDuration: 'Wybierz czas ładowania', chargingDuration: 'Czas ładowania', findingWindow: 'Szukam okna o najniższej emisji…', noWindow: 'Prognoza najlepszego okna jest teraz niedostępna. Spróbuj później.', bestWindow: 'NAJLEPSZE OKNO WG PROGNOZY', forecastAverage: 'Średnia prognoza', forecastNote: 'Na podstawie prognozowanej emisyjności. Prognoza może się zmienić.', bannerTitle: 'Ładuj mądrzej i ruszaj w drogę.', bannerSubtitle: 'Oszczędzaj czas i pieniądze podczas każdej podróży.', discover: 'Poznaj Voltrielle', privacy: 'Prywatność', terms: 'Warunki', helpCenter: 'Centrum pomocy', madeForRoad: 'Stworzone na drogę', switchLanguage: 'Zmień język', switchTheme: 'Zmień motyw kolorystyczny', languageName: 'Polski',
  },
} as const

const sourceColors: Record<string, string> = { wind: '#63a77b', solar: '#e9b65c', hydro: '#6aa9c3', nuclear: '#8295bd', biomass: '#94ad65', gas: '#b8c2ba', coal: '#718078', imports: '#b4a1c9' }

function nextFullHour() {
  const date = new Date()
  date.setHours(date.getHours() + 1, 0, 0, 0)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

function Pin({ className = '' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.8"/></svg>
}

export default function ChargeWiseApp() {
  const [language, setLanguage] = useState<Language>(() => localStorage.getItem('chargewise-language') === 'en' ? 'en' : 'pl')
  const [theme, setTheme] = useState<Theme>(() => localStorage.getItem('chargewise-theme') === 'dark' ? 'dark' : 'light')
  const t = copy[language]
  const locale = language === 'pl' ? 'pl-PL' : 'en-GB'
  const [query, setQuery] = useState('')
  const [fastOnly, setFastOnly] = useState(false)
  const [showAllChargers, setShowAllChargers] = useState(false)
  const [mapSectionVisible, setMapSectionVisible] = useState(false)
  const mapSectionRef = useRef<HTMLElement>(null)
  const [chargers, setChargers] = useState<Charger[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [reservationOpen, setReservationOpen] = useState(false)
  const [reservationName, setReservationName] = useState('Jamie Doe')
  const [reservationStart, setReservationStart] = useState(nextFullHour)
  const [reservationHours, setReservationHours] = useState(1)
  const [reservationBusy, setReservationBusy] = useState(false)
  const [reservationMessage, setReservationMessage] = useState('')
  const [reservationError, setReservationError] = useState(false)
  const [energyDays, setEnergyDays] = useState<EnergyDay[]>([])
  const [energyLoading, setEnergyLoading] = useState(true)
  const [energyError, setEnergyError] = useState(false)
  const [windowHours, setWindowHours] = useState(2)
  const [bestWindow, setBestWindow] = useState<BestWindow | null>(null)
  const [windowLoading, setWindowLoading] = useState(true)
  const [windowError, setWindowError] = useState(false)
  useEffect(() => { localStorage.setItem('chargewise-language', language) }, [language])
  useEffect(() => { localStorage.setItem('chargewise-theme', theme) }, [theme])
  useEffect(() => { document.documentElement.lang = language }, [language])
  useEffect(() => {
    const section = mapSectionRef.current
    if (!section) return
    if (typeof IntersectionObserver === 'undefined') {
      setMapSectionVisible(true)
      return
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setMapSectionVisible(true)
        observer.disconnect()
      }
    }, { rootMargin: '220px' })
    observer.observe(section)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    fetch(`${apiBaseUrl}/api/chargers`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Could not load chargers from the server.')
        return response.json() as Promise<Charger[]>
      })
      .then((data) => {
        setChargers(data)
        setSelectedId(data[0]?.id ?? null)
        setError('')
      })
      .catch((fetchError: unknown) => {
        if (fetchError instanceof Error && fetchError.name !== 'AbortError') {
          setError('API_ERROR')
        }
      })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [])
  useEffect(() => {
    fetch(`${apiBaseUrl}/api/reservations`)
      .then((response) => response.ok ? response.json() as Promise<Reservation[]> : Promise.reject(new Error('Could not load reservations.')))
      .then(setReservations)
      .catch(() => setReservationMessage(t.reservationsUnavailable))
  }, [t.reservationsUnavailable])
  useEffect(() => {
    const controller = new AbortController()
    setEnergyLoading(true)
    const today = new Date()
    const dates = [-1, 0, 1].map((offset) => {
      const date = new Date(today)
      date.setUTCDate(date.getUTCDate() + offset)
      return date.toISOString().slice(0, 10)
    })
    Promise.all(dates.map(async (date) => {
      const response = await fetch(`${apiBaseUrl}/api/energy/mix?date=${date}`, { signal: controller.signal })
      if (!response.ok) throw new Error('Energy mix unavailable')
      return await response.json() as EnergyDay
    }))
      .then(setEnergyDays)
      .catch((fetchError: unknown) => {
        if (!(fetchError instanceof Error && fetchError.name === 'AbortError')) setEnergyError(true)
      })
      .finally(() => { if (!controller.signal.aborted) setEnergyLoading(false) })
    return () => controller.abort()
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    setWindowLoading(true)
    setWindowError(false)
    fetch(`${apiBaseUrl}/api/energy/best-window?hours=${windowHours}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('No forecast window available')
        return response.json() as Promise<BestWindow>
      })
      .then(setBestWindow)
      .catch((fetchError: unknown) => {
        if (!(fetchError instanceof Error && fetchError.name === 'AbortError')) setWindowError(true)
      })
      .finally(() => { if (!controller.signal.aborted) setWindowLoading(false) })
    return () => controller.abort()
  }, [windowHours])
  const visibleChargers = useMemo(() => chargers.filter((charger) => {
    const matches = `${charger.name} ${charger.location} ${charger.connectorType}`.toLowerCase().includes(query.toLowerCase())
    return matches && (!fastOnly || charger.powerKw >= 50)
  }), [chargers, query, fastOnly])
  const displayedChargers = showAllChargers ? visibleChargers : visibleChargers.slice(0, 3)
  const selectedCharger = chargers.find((charger) => charger.id === selectedId) ?? visibleChargers[0]
  const upcomingReservations = reservations.filter((reservation) => !reservation.cancelled && new Date(reservation.endAt) > new Date()).sort((a, b) => a.startAt.localeCompare(b.startAt))
  const energySummaries = useMemo(() => energyDays.map((day) => {
    if (!day.periods.length) return { ...day, clean: null, sources: [] as FuelShare[] }
    const totals = new Map<string, number>()
    day.periods.forEach((period) => period.generationmix?.forEach((source) => totals.set(source.fuel, (totals.get(source.fuel) ?? 0) + source.perc)))
    const sources = [...totals.entries()].map(([fuel, total]) => ({ fuel, perc: total / day.periods.length })).sort((a, b) => b.perc - a.perc).slice(0, 4)
    const clean = day.periods.reduce((sum, period) => sum + period.cleanEnergyPercent, 0) / day.periods.length
    return { ...day, clean, sources }
  }), [energyDays])

  async function createReservation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedCharger) return
    const start = new Date(reservationStart)
    if (!Number.isFinite(start.getTime()) || start.getMinutes() !== 0) {
      setReservationError(true)
      setReservationMessage(t.fullHourError)
      return
    }
    setReservationBusy(true)
    setReservationMessage('')
    try {
      const end = new Date(start.getTime() + reservationHours * 60 * 60 * 1000)
      const response = await fetch(`${apiBaseUrl}/api/reservations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chargerId: selectedCharger.id, userName: reservationName, startAt: start.toISOString(), endAt: end.toISOString() }),
      })
      if (!response.ok) {
        const detail = await response.json().catch(() => null) as { detail?: string; message?: string } | null
        throw new Error(response.status === 409 ? t.overlapError : detail?.detail ?? detail?.message ?? t.reserveError)
      }
      const created = await response.json() as Reservation
      setReservations((current) => [...current, created].sort((a, b) => a.startAt.localeCompare(b.startAt)))
      setReservationError(false)
      setReservationMessage(t.reserveSuccess)
      setReservationOpen(false)
    } catch (createError) {
      setReservationError(true)
      setReservationMessage(createError instanceof Error ? createError.message : t.reserveError)
    } finally {
      setReservationBusy(false)
    }
  }

  async function cancelReservation(id: number) {
    try {
      const response = await fetch(`${apiBaseUrl}/api/reservations/${id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('Could not cancel this reservation.')
      setReservations((current) => current.map((reservation) => reservation.id === id ? { ...reservation, cancelled: true } : reservation))
      setReservationError(false)
      setReservationMessage(t.cancelSuccess)
    } catch (cancelError) {
      setReservationError(true)
      setReservationMessage(cancelError instanceof Error ? cancelError.message : t.cancelError)
    }
  }

  function formatReservationTime(value: string) {
    return new Date(value).toLocaleString(locale, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  }

  return <div className="app-shell" data-theme={theme}>
    <aside className="sidebar">
      <a className="brand" href="#home" aria-label="Voltrielle home"><span className="brand-mark"><span /></span><span>volt<span className="brand-light">rielle</span></span></a>
      <div className="side-label">{t.menu}</div>
      <nav className="side-nav" aria-label="Main navigation">
        <a className="nav-item" href="#stations"><span className="nav-icon">ϟ</span>{language === 'pl' ? 'Ładowarki' : 'Chargers'}</a>
        <a className="nav-item" href="#map"><span className="nav-icon">⌖</span>{language === 'pl' ? 'Mapa' : 'Map'}</a>
        <a className="nav-item" href="#reservations"><span className="nav-icon">◷</span>{language === 'pl' ? 'Rezerwacje' : 'Reservations'}</a>
        <a className="nav-item" href="#energy"><span className="nav-icon">↗</span>{language === 'pl' ? 'Energia' : 'Energy'}</a>
      </nav>
    </aside>
    <main className="main-area" id="home">
      <header className="topbar"><div className="breadcrumbs">{t.workspace} <span>/</span> <strong>{language === 'pl' ? 'Ładowarki' : 'Chargers'}</strong></div><div className="top-actions"><button className="mode-button" type="button" title={t.switchTheme} aria-label={t.switchTheme} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? '☾' : '☀'}</button><button className="language-button" type="button" title={t.switchLanguage} onClick={() => setLanguage(language === 'pl' ? 'en' : 'pl')}>{language === 'pl' ? 'PL' : 'EN'}</button></div></header>
      <div className="page-content">
        <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> {t.eyebrow}</div><h1>{t.headline} <em>{t.charge}</em></h1><p className="subtitle">{t.subtitle}</p></div></div>
        <section className="search-panel" aria-label={t.where}><div className="search-main"><Pin className="search-pin"/><div className="search-copy"><label htmlFor="station-search">{t.where}</label><div className="search-input-wrap"><input id="station-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.searchPlaceholder}/></div></div><button className="search-button" type="button" onClick={() => document.getElementById('station-search')?.focus()}>{t.search} <span>→</span></button></div><div className="search-options"><button className={`option-chip filter-chip ${fastOnly ? 'selected' : ''}`} type="button" onClick={() => setFastOnly(!fastOnly)}><span className="bolt">ϟ</span> {t.fastCharging} <span className={`toggle ${fastOnly ? 'on' : ''}`}><i/></span></button></div></section>
        <div className="section-heading"><div><h2>{t.stations} <span className="result-count">{visibleChargers.length.toString().padStart(2, '0')}</span></h2><p>{t.stationsSubtitle}</p></div><span className="api-status"><i className={error ? 'offline' : loading ? 'pending' : ''}/>{error ? t.offline : loading ? t.connecting : t.connected}</span></div>
        <div className="content-grid"><section className="station-list" id="stations" aria-label={t.stations}>{loading && <div className="empty-state">{t.loadingChargers}</div>}{error && <div className="empty-state error-state">{t.apiError}</div>}{!loading && !error && displayedChargers.map((charger) => <button className={`station-card ${selectedCharger?.id === charger.id ? 'chosen' : ''}`} key={charger.id} onClick={() => setSelectedId(charger.id)} type="button"><span className="station-logo greenway">ϟ</span><span className="station-main"><span className="station-name">{charger.name}</span><span className="station-address">{charger.location}</span><span className="station-meta"><span className="connector-type">{charger.connectorType}</span><span className="meta-divider"/><span className="power">ϟ {charger.powerKw} kW</span></span></span><span className="station-price"><strong>{charger.powerKw}</strong><small>kW max</small><span className="card-arrow">↗</span></span></button>)}{!loading && !error && visibleChargers.length === 0 && <div className="empty-state">{t.noChargers}</div>}{!loading && !error && visibleChargers.length > 3 && <button className="list-more" type="button" aria-expanded={showAllChargers} aria-controls="stations" onClick={() => setShowAllChargers((current) => !current)}>{showAllChargers ? (language === 'pl' ? 'Pokaż mniej' : 'Show fewer') : `${language === 'pl' ? 'Pokaż pozostałe' : 'Show remaining'} (${visibleChargers.length - 3})`}</button>}</section>
          <section className="charger-detail" aria-label={t.networkCharger}><div className="detail-top"><span className="detail-icon">ϟ</span><span className="detail-label"><i/> {t.networkCharger}</span></div>{selectedCharger ? <><h3>{selectedCharger.name}</h3><p className="detail-location"><Pin className="detail-pin"/>{selectedCharger.location}</p><div className="detail-specs"><div><span>{t.maxPower}</span><strong>{selectedCharger.powerKw} <small>kW</small></strong></div><div><span>{t.connector}</span><strong>{selectedCharger.connectorType === 'Not listed' ? t.notListed : selectedCharger.connectorType}</strong></div></div><div className="detail-note"><span>i</span><p>{language === 'pl' ? 'Lokalizacje pochodzą z londyńskiego zestawienia ESB Energy ze stycznia 2025 r.' : 'Locations are from ESB Energy’s January 2025 London list.'}</p></div><button className="reserve-open" type="button" onClick={() => { setReservationOpen(!reservationOpen); setReservationMessage(''); setReservationError(false) }}>{reservationOpen ? t.closeReservation : t.reserve} <span>→</span></button>{reservationOpen && <form className="reservation-form" onSubmit={createReservation}><label>{t.yourName}<input value={reservationName} onChange={(event) => setReservationName(event.target.value)} required maxLength={100}/></label><div className="reservation-fields"><label>{t.startTime}<input type="datetime-local" step="3600" value={reservationStart} onChange={(event) => setReservationStart(event.target.value)} required/></label><label>{t.duration}<select value={reservationHours} onChange={(event) => setReservationHours(Number(event.target.value))}>{[1, 2, 3, 4, 5, 6].map((hours) => <option key={hours} value={hours}>{hours} {hours === 1 ? t.hour : t.hours}</option>)}</select></label></div><button className="reservation-submit" type="submit" disabled={reservationBusy}>{reservationBusy ? t.reserving : t.reserveConfirm}</button></form>}</> : <div className="detail-empty">{t.chooseCharger}</div>}<div className="detail-bottom"><span>{language === 'pl' ? 'Dane lokalizacji: ESB Energy' : 'Location data: ESB Energy'}</span></div></section>
        </div>
        {reservationMessage && <p className={`reservation-message ${reservationError ? 'error' : ''}`} role="status">{reservationMessage}</p>}
        <section className="upcoming-section" id="reservations"><div className="section-heading"><div><h2>{t.upcoming} <span className="result-count">{upcomingReservations.length.toString().padStart(2, '0')}</span></h2><p>{t.upcomingSubtitle}</p></div></div>{upcomingReservations.length ? <div className="reservation-list">{upcomingReservations.map((reservation) => <article className="reservation-card" key={reservation.id}><span className="reservation-date-icon">◷</span><div className="reservation-summary"><strong>{reservation.charger.name}</strong><span>{reservation.charger.location}</span></div><div className="reservation-time"><strong>{formatReservationTime(reservation.startAt)}</strong><span>{language === 'pl' ? 'do' : 'until'} {formatReservationTime(reservation.endAt)}</span></div><button type="button" className="cancel-reservation" onClick={() => cancelReservation(reservation.id)}>{t.cancel}</button></article>)}</div> : <div className="reservations-empty">{t.noReservations}</div>}</section>
        <section className="map-section" id="map" ref={mapSectionRef}><div className="section-heading"><div><h2>{language === 'pl' ? 'Mapa ładowarek' : 'Charger map'}</h2><p>{language === 'pl' ? 'Lokalizacje stacji w Twojej sieci.' : 'Locations of chargers in your network.'}</p></div><span className="energy-source">Mapbox</span></div>{mapSectionVisible ? <Suspense fallback={<div className="mapbox-missing-token">{language === 'pl' ? 'Ładowanie mapy…' : 'Loading map…'}</div>}><MapboxChargeMap chargers={chargers} language={language} theme={theme}/></Suspense> : <div className="mapbox-missing-token">{language === 'pl' ? 'Mapa załaduje się po otwarciu tej sekcji.' : 'The map will load when you open this section.'}</div>}</section>
        <section className="energy-section" id="energy"><div className="section-heading"><div><h2>{t.energy}</h2><p>{t.energySubtitle}</p></div><span className="energy-source">{t.neso}</span></div><div className="energy-grid"><section className="energy-mix-panel"><div className="energy-panel-heading"><div><strong>{t.mix}</strong><span>{t.mixSubtitle}</span></div><span className="energy-unit">{t.utc}</span></div>{energyLoading ? <div className="energy-state">{t.energyLoading}</div> : energyError ? <div className="energy-state energy-error">{t.energyError}</div> : <div className="energy-days">{energySummaries.map((day, index) => <article className="energy-day" key={day.date}><div className="energy-day-heading"><strong>{index === 0 ? t.yesterday : index === 1 ? t.today : t.tomorrow}</strong><span>{new Date(`${day.date}T12:00:00`).toLocaleDateString(locale, { month: 'short', day: 'numeric' })}</span></div>{day.clean === null ? <div className="mix-unavailable">{t.mixUnavailable}</div> : <><div className="clean-share"><strong>{Math.round(day.clean)}<small>%</small></strong><span>{t.cleanShare}</span></div><div className="mix-bar" aria-label={`${Math.round(day.clean)}% ${t.cleanShare}`}>{day.sources.map((source) => <i key={source.fuel} title={`${source.fuel}: ${Math.round(source.perc)}%`} style={{ width: `${source.perc}%`, background: sourceColors[source.fuel] ?? '#aab6ab' }}/>)}</div><div className="source-list">{day.sources.slice(0, 3).map((source) => <span key={source.fuel}><i style={{ background: sourceColors[source.fuel] ?? '#aab6ab' }}/>{source.fuel} <b>{Math.round(source.perc)}%</b></span>)}</div></>}</article>)}</div>}</section><section className="best-window-panel"><div className="energy-panel-heading"><div><strong>{t.greenerWindow}</strong><span>{t.chooseDuration}</span></div><span className="window-bolt">ϟ</span></div><label className="window-duration">{t.chargingDuration}<select value={windowHours} onChange={(event) => setWindowHours(Number(event.target.value))}>{[1, 2, 3, 4, 5, 6].map((hours) => <option key={hours} value={hours}>{hours} {hours === 1 ? t.hour : t.hours}</option>)}</select></label>{windowLoading ? <div className="energy-state">{t.findingWindow}</div> : windowError || !bestWindow ? <div className="energy-state energy-error">{t.noWindow}</div> : <div className="window-result"><span className="window-label">{t.bestWindow}</span><strong className="window-time">{new Date(bestWindow.from).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })} – {new Date(bestWindow.to).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })}</strong><span className="window-date">{new Date(bestWindow.from).toLocaleDateString(locale, { weekday: 'long', month: 'short', day: 'numeric' })}</span><div className="carbon-value"><span>{t.forecastAverage}</span><strong>{Math.round(bestWindow.averageCarbonIntensity)} <small>gCO₂/kWh</small></strong></div><p>{t.forecastNote}</p></div>}</section></div></section>
        <footer className="footer"><span>© 2026 Voltrielle</span><span>{t.madeForRoad} <b>✳</b></span></footer>
      </div>
    </main>
  </div>
}
