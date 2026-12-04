# MMM-boiler

Shows the state of a home water heater: on or off, the water temperature, upcoming scheduled runs, and a bar of recent on and off periods.

A module for [MagicMirror²](https://magicmirror.builders).

## Installation

```sh
cd ~/MagicMirror/modules
git clone https://github.com/glissak/MMM-boiler.git
```

No `npm install` is needed.

## Configuration

```js
{
	module: "MMM-boiler",
	header: "בוילר",
	position: "top_right",
	config: {
		url: "http://localhost:1880/Boiler/Data",
		updateInterval: 1000,
		animationSpeed: 0
	}
},
```

| Option | Default | Description |
| --- | --- | --- |
| `url` | none | Address that returns the data (required) |
| `updateInterval` | 30 minutes | Time between requests while the boiler is on, in milliseconds |
| `idleInterval` | 10 seconds | Time between requests while the boiler is off, in milliseconds; never shorter than `updateInterval` |
| `animationSpeed` | `1000` | Fade time when the display changes, in milliseconds |
| `initialLoadDelay` | `1000` | Delay before the first load, in milliseconds |
| `retryDelay` | `2500` | Delay before retrying after an error, in milliseconds |

## Data

This module is built for the author's own setup: a Node-RED flow that follows the water heater over MQTT and returns JSON of the form `{ "Boiler": { "status": false, "timer": 0, "BoilerTemp": "21.6", "schedular": [], "log": [] } }`. Each `schedular` row has `start`, `stop`, `duration` and `starting`; each `log` row has `TimeStamp` and `Operation`. The browser fetches `url` directly, so the endpoint must allow cross-origin requests.

## License

MIT. See [LICENSE](LICENSE).
