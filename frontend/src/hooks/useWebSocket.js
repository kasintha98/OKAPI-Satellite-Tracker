import { useEffect, useRef, useState } from 'react'
import { Client } from '@stomp/stompjs'

/**
 * Custom hook that connects to the Spring Boot STOMP WebSocket endpoint.
 * Subscribes to /topic/alerts and the live telemetry topics for satellites.
 * Reconnects automatically if the connection drops.
 *
 * @param {function} onAlert - called with the parsed Alert object on each message
 * @param {function} onTelemetry - called with the satellite id and parsed telemetry snapshot on each telemetry message
 * @param {string[]} activeSatelliteIds - satellite ids to subscribe to for telemetry
 * @returns {{ connected: boolean, telemetryBySatelliteId: Record<string, object> }}
 */
export function useWebSocket(onAlert, onTelemetry, activeSatelliteIds = []) {
  const [connected, setConnected] = useState(false)
  const [telemetryBySatelliteId, setTelemetryBySatelliteId] = useState({})

  //Keep onAlert stable across renders without forcing reconnect
  const onAlertRef = useRef(onAlert)
  useEffect(() => { onAlertRef.current = onAlert }, [onAlert])

  const onTelemetryRef = useRef(onTelemetry)
  useEffect(() => { onTelemetryRef.current = onTelemetry }, [onTelemetry])

  const activeSatelliteIdsRef = useRef(activeSatelliteIds)
  useEffect(() => { activeSatelliteIdsRef.current = activeSatelliteIds }, [activeSatelliteIds])

  const clientRef = useRef(null)
  const telemetrySubscriptionsRef = useRef([])

  const syncTelemetrySubscriptions = () => {
    const client = clientRef.current

    if (!client) {
      return
    }

    //Subscribe only to the unique and non empty satellite ids currently in view.
    //So it will keep the WebSocket traffic limited
    const uniqueIds = [...new Set(activeSatelliteIdsRef.current)].filter(Boolean)

    telemetrySubscriptionsRef.current.forEach(sub => sub.unsubscribe())
    telemetrySubscriptionsRef.current = uniqueIds.map((satelliteId) => (
      client.subscribe(`/topic/telemetry/${satelliteId}`, (frame) => {
        try {
          const telemetry = JSON.parse(frame.body)
          setTelemetryBySatelliteId(prev => ({
            ...prev,
            [satelliteId]: telemetry,
          }))
          if (onTelemetryRef.current) {
            onTelemetryRef.current(satelliteId, telemetry)
          }
        } catch (e) {
          console.error('[WS] Failed to parse telemetry:', e)
        }
      })
    ))
  }

  useEffect(() => {
    const client = new Client({
      //Connect directly to Spring Boot
      brokerURL: 'ws://localhost:8080/ws',
      reconnectDelay: 5000,

      onConnect: () => {
        setConnected(true);
        client.subscribe('/topic/alerts', (frame) => {
          try {
            const alert = JSON.parse(frame.body)
            onAlertRef.current(alert)
          } catch (e) {
            console.error('[WS] Failed to parse alert:', e)
          }
        })
        // Once connected make sure telemetry subscriptions reflect current active satellites.
        syncTelemetrySubscriptions();
      },

      onDisconnect: () => setConnected(false),
      onStompError: (frame) => {
        console.error('[WS] STOMP error:', frame)
        setConnected(false)
      },
      onWebSocketError: () => setConnected(false),
    })

    clientRef.current = client
    client.activate()

    return () => {
      telemetrySubscriptionsRef.current.forEach(sub => sub.unsubscribe())
      telemetrySubscriptionsRef.current = []
      clientRef.current = null
      client.deactivate()
    }
  }, []) //disable react hooks exhaustive-deps because we want this to run only once on mount

  useEffect(() => {
    if (!connected || !clientRef.current) {
      return undefined
    }

    // When the list of active satellites changes, keep local telemetry state for those ids only
    const uniqueIds = [...new Set(activeSatelliteIds)].filter(Boolean)
    setTelemetryBySatelliteId(prev => {
      const next = {}

      uniqueIds.forEach(satelliteId => {
        if (prev[satelliteId]) {
          next[satelliteId] = prev[satelliteId]
        }
      })

      return next
    })

    syncTelemetrySubscriptions()

    return () => {
      telemetrySubscriptionsRef.current.forEach(sub => sub.unsubscribe())
      telemetrySubscriptionsRef.current = []
    }
  }, [connected, activeSatelliteIds.join('|')])

  return { connected, telemetryBySatelliteId }
}
