# OKAPI Satellite Tracker (Orbital Conjunction Warning System)

## What This App Does

This is a demo mission control dashboard for tracking satellite behaviour. When a potential orbital conjunction (collision risk) is detected or when a satellite's operational status changes, the system:

1. **Publishes** a domain event to **RabbitMQ** (the producer)
2. **Consumes** the event asynchronously (the consumer)
3. **Persists** an Alert document to **MongoDB**
4. **Broadcasts** the alert in real time over a **WebSocket** (STOMP)
5. **Updates** the **React** dashboard without any page reload

## Architecture

You can also find the exported diagram image files inside **Architecture Docs** folder for much clearer view.

```mermaid
flowchart TB
    subgraph FE ["Frontend - React :5173"]
        VT["View Tabs <br> Telemetry Dashboard and Satellite Fleet"]
        TD["Telemetry Dashboard <br> Chart.js live charts + metric selectors"]
        UI["Satellite Fleet <br> CRUD table + filter + search"]
        AF["Alert Feed <br> /topic/alerts subscriber"]
        WH["useWebSocket hook <br> (stompjs) <br> alerts + live telemetry subscribers"]
        UI_API["Axios HTTP client"]
        VT --- TD
        VT --- UI
        TD --- WH
        AF --- WH
        UI --- UI_API
    end

    subgraph BE ["Backend - Spring Boot :8080"]
        subgraph REST ["REST Layer"]
            SC["SatelliteController <br> GET POST PUT DELETE <br> /simulate/conjunction <br> /simulate/signal-lost"]
            AC["AlertController <br> GET PUT DELETE <br> /acknowledge"]
        end

        subgraph SVC ["Service Layer"]
            SS["SatelliteService <br> business logic <br> event trigger on status change"]
            AS["AlertService <br> persist + broadcast"]
            TS["TelemetrySimulationService <br> 5-second scheduler <br> orbital drift + velocity"]
        end

        subgraph MSG ["Messaging"]
            PRD["SatelliteEventProducer <br> publishEvent()"]
            CON["SatelliteEventConsumer <br> @RabbitListener"]
        end

        subgraph WS ["WebSocket"]
            STOMP["STOMP Broker <br> /ws endpoint <br> /topic/alerts + /topic/telemetry/{id}"]
            SMT["SimpMessagingTemplate <br> convertAndSend()"]
        end

        SC --> SS
        AC --> AS
        SS --> PRD
        SS --> SR[("SatelliteRepository")]
        AS --> AR[("AlertRepository")]
        TS --> SR
        TS --> SMT
        CON --> AS
        AS --> SMT
        SMT --> STOMP
    end

    subgraph INFRA ["Infrastructure"]
        subgraph RABBIT ["RabbitMQ :5672"]
            EX["satellite.exchange <br> TopicExchange"]
            Q["satellite.events.queue <br> durable"]
            EX -->|"routing key: <br> satellite.event"| Q
        end

        subgraph MONGO ["MongoDB :27017"]
            SAT_COL[("satellites <br> collection")]
            ALT_COL[("alerts <br> collection")]
        end

        MGMT["Management UI <br> :15672"]
    end

    %% Frontend <-> Backend connections
    UI_API <--> |"HTTP REST <br> /api/satellites <br> /api/alerts"| REST
    WH <--> |"WebSocket <br> ws://localhost:8080/ws"| STOMP

    %% Backend <-> Infrastructure connections
    PRD --> |"AMQP publish <br> JSON + JavaTimeModule"| EX
    Q --> |"consume message"| CON
    SR <--> SAT_COL
    AR <--> ALT_COL
    RABBIT -.-> |"monitor"| MGMT

    subgraph TELEMETRY ["Key telemetry flow - live orbital charts"]
        direction LR
        T1["① Scheduler ticks every 5 seconds"] --> T2["② TelemetrySimulationService"]
        T2 --> T3["③ /topic/telemetry/{satelliteId}"]
        T3 --> T4["④ useWebSocket receives snapshot"]
        T4 --> T5["⑤ Telemetry history buffer"]
        T5 --> T6["⑥ Chart.js dashboard updates instantly"]
    end

    subgraph FLOW ["Key event flow - conjunction simulation"]
        direction LR
        F1["① User clicks ⚠ Conj."] --> F2["② POST /simulate/conjunction"]
        F2 --> F3["③ SatelliteService"]
        F3 --> F4["④ Producer → RabbitMQ"]
        F4 --> F5["⑤ Consumer"]
        F5 --> F6["⑥ AlertService <br> save to MongoDB"]
        F6 --> F7["⑦ WebSocket push <br> → React UI"]
    end

    style FE fill:#B3FDFF,stroke:#1e3050,color:#0d1520
    style BE fill:#B3FDFF,stroke:#1e3050,color:#0d1520
    style INFRA fill:#B3FDFF,stroke:#1e3050,color:#0d1520
    style FLOW fill:#DEFFCC,stroke:#2d8cf0,color:#0d1520
    style RABBIT fill:#DEFFCC,stroke:#f0a800,color:#0d1520
    style MONGO fill:#DEFFCC,stroke:#29e38a,color:#0d1520
    style WS fill:#DEFFCC,stroke:#2d8cf0,color:#0d1520
    style MSG fill:#DEFFCC,stroke:#9b72cf,color:#0d1520
```

## Tech Stack

| Layer        | Technology                      | Version  |
|--------------|---------------------------------|----------|
| Frontend     | React                           | 18       |
| Build tool   | Vite                            | 5        |
| WS client    | stompjs                         | 7        |
| Charts       | Chart.js                        | 4        |
| HTTP client  | Axios                           | 1.6      |
| Backend      | Spring Boot                     | 2.7.18   |
| Language     | Java                            | 8        |
| Database     | MongoDB                         | 7        |
| Message bus  | RabbitMQ                        | 3.12     |
| WS protocol  | STOMP over native WebSocket     | -        |
| Backend Tests| JUnit 5 + Mockito               | -        |
| Frontend Tests| vitest                         | -        |


## Prerequisites

Make sure you have the following installed.

| Tool       | Minimum Version | Check command            |
|------------|-----------------|--------------------------|
| Java       | 8               | java -version            |
| Maven      | 3.6             | mvn -version             |
| Node.js    | 18+             | node -v                  |
| MongoDB    | 7+              | mongod --version         |
| Docker     | any             | docker -v  (optional)    |


## How to Start Locally

## Step 1 - Start MongoDB

Make sure MongoDB is started and running.

```bash
# macOS (Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongod

```

## Step 2 - Start RabbitMQ

Choose the relavant option matches your setup.

### Option A - Docker (If RabbitMQ not installed locally)

```bash
# From the project root
docker compose up -d

# Verify it is running
docker compose ps
```

### Option B - If already have RabbitMQ installed locally

If RabbitMQ is already installed and running on your machine, just verify it is up:

```bash
# macOS (Homebrew)
brew services start rabbitmq

# Linux (systemd)
sudo systemctl start rabbitmq-server

# Verify it is responding
rabbitmq-diagnostics ping
```

The app connects with the default credentials `guest / guest` on `localhost:5672`.

To access the Management UI go to http://localhost:15672 (guest / guest).

## Step 3 - Start the Backend

```bash
cd backend
mvn spring-boot:run
```

- Runs on **http://localhost:8080**
- On first start, demo satellite data is seeded into MongoDB automatically

## Step 4 - Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

- Runs on **http://localhost:5173**
- Open this URL in your browser


## All services should now be running

| Service          | URL                          |
|------------------|------------------------------|
| React UI         | http://localhost:5173        |
| Spring Boot API  | http://localhost:8080        |
| RabbitMQ AMQP    | localhost:5672               |
| RabbitMQ UI      | http://localhost:15672       |
| MongoDB          | localhost:27017              |


## Running the Tests

### Backend
```bash
cd backend
mvn test
```
### Frontend
```bash
cd frontend
npm run test
```


## REST API Reference

### Satellites

| Method | Endpoint                                       | Description                              |
|--------|------------------------------------------------|------------------------------------------|
| GET    | /api/satellites                              | List all satellites                      |
| GET    | /api/satellites/{id}                         | Get satellite by ID                      |
| POST   | /api/satellites                              | Create satellite                         |
| PUT    | /api/satellites/{id}                         | Update satellite (status change -> event) |
| DELETE | /api/satellites/{id}                         | Delete satellite                         |
| POST   | /api/satellites/{id}/simulate/conjunction    | Trigger conjunction event via RabbitMQ |
| POST   | /api/satellites/{id}/simulate/signal-lost    | Trigger signal-lost event via RabbitMQ |

### Alerts

| Method | Endpoint                          | Description                    |
|--------|-----------------------------------|--------------------------------|
| GET    | /api/alerts                     | All alerts                     |
| GET    | /api/alerts/unacknowledged       | Unacknowledged alerts only     |
| GET    | /api/alerts/satellite/{id}      | Alerts for a specific satellite |
| PUT    | /api/alerts/{id}/acknowledge    | Acknowledge an alert           |
| DELETE | /api/alerts/{id}                | Delete an alert                |

### WebSocket

| Endpoint           | Description                         |
|--------------------|-------------------------------------|
| ws://localhost:8080/ws | STOMP WebSocket endpoint     |
| /topic/alerts    | Subscribe to receive Alert pushes   |
| /topic/telemetry/{satelliteId} | Subscribe to live telemetry snapshot data |

### Example payloads

**Create satellite:**
```json
{
  "name": "MySat-1",
  "noradId": "99001",
  "orbit": "LEO",
  "status": "ACTIVE",
  "altitude": 550,
  "inclination": 53.0,
  "operator": "OKAPI"
}
```

**Update (triggers RabbitMQ event if status changes):**
```json
{
  "name": "MySat-1",
  "noradId": "99001",
  "orbit": "LEO",
  "status": "WARNING",
  "altitude": 550,
  "inclination": 53.0,
  "operator": "OKAPI"
}
```

## How to Trigger Alerts from the Frontend

All three alert types travel the same pipeline:
**Frontend -> REST -> RabbitMQ -> Consumer -> MongoDB -> WebSocket -> Alert Feed**

Watch the right side **Alert Feed** panel update in real time after each trigger.

### 1 - Conjunction Warning

Simulates a close approach detected between a satellite and a debris object.

1. Find any satellite in the table in Satellite Fleet tab
2. Click the **⚠️ Conj.** button on that row
3. Watch the Alert Feed. A new **CONJUNCTION WARNING** card appears instantly
4. Severity will be **HIGH**

### 2 - Signal Lost

Simulates loss of telemetry signal from a satellite.

1. Find any satellite in the table in Satellite Fleet tab
2. Click the 📶 button on that row
3. Watch the Alert Feed. A new **SIGNAL LOST** card appears instantly
4. Severity will be **CRITICAL**

### 3 - Status Change

Simulates an operator updating a satellite's operational status.
This is the only alert that also updates the satellite record in MongoDB.

1. Click the ✎ (edit) button on any satellite row
2. In the modal, change the **Operational Status** dropdown to any different value
   - `ACTIVE -> WARNING` produces a **HIGH** severity alert
   - `ACTIVE -> MANEUVERING` produces a **MEDIUM** severity alert
   - `ACTIVE -> INACTIVE` produces a **LOW** severity alert
3. Click **Update Satellite**
4. Watch the Alert Feed. A new **STATUS CHANGE** card appears instantly
5. The status badge in the satellite table also updates

**Note:** If you save the form without changing the status field,
no alert is triggered, only actual status transitions fire an event.

### Acknowledging an alert

1. Click **ACK** on any unacknowledged alert card
2. The card fades out and the **Unacknowledged** counter in the stats bar decreases
3. Acknowledged alerts remain visible but dimmed for audit purposes

### Dismissing an alert

1. Click **✕** on any alert card to remove it entirely from the feed

## Technical Stack Justification

| Technology Component | Architectural Choice | Reason & Benefit |
| --- | --- | --- |
| MongoDB | Unified storage for collections | Satellites and alerts are document shaped. They require no complex joins and benefit from flexible fields. A schema free layout means adding new event types later requires no database migrations. |
| RabbitMQ | Queue placement between services and alerts | Decouples the write path from the notification path. Good for async communication and fault tolerance. If the service is slow or temporarily fails, the message sits safely in the queue and gets processed when ready.  |
| STOMP over WebSockets | Messaging layer protocol | STOMP adds a lightweight messaging layer on top of WebSocket. It gives you named channels (destinations). So you can have multiple subscribers on different topics over one connection. |