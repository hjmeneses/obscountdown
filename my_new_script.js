// Conexión a obs-websocket para los botones del dock.
// La dirección y la contraseña NO van en el código: se guardan en localStorage desde
// el diálogo de ajustes del dock (botón ⚙). Claves: obs.url, obs.pass.
const obs = new OBSWebSocket();

const OBS_DEFAULT_URL = 'ws://127.0.0.1:4455';
const obsSettings = () => ({
    url: localStorage.getItem('obs.url') || OBS_DEFAULT_URL,
    pass: localStorage.getItem('obs.pass') || undefined,
});

const IsConnected = () => obs.identified;

const HandleError = (message, err) => {
    console.error(`${message}:`, err?.code || 'N/A', err?.message || 'No additional error details');
};

const PerformOBSCall = async (method, params, successMessage) => {
    if (!IsConnected()) await connectOBS();
    if (!IsConnected()) {
        return HandleError(`Cannot perform OBS Call ${method}. OBS WebSocket is not connected.`);
    }
    try {
        const response = await obs.call(method, params);
        console.log(successMessage, response);
    } catch (err) {
        HandleError(`Failed to perform OBS call - ${method}`, err);
    }
};

const EnableFilter = async (sourceName, filterName, filterEnabled) => {
    if (!sourceName || !filterName) {
        return HandleError('Source name and filter name are required');
    }
    await PerformOBSCall('SetSourceFilterEnabled', {
        sourceName,
        filterName,
        filterEnabled,
    }, `Filter '${filterName}' enabled status set to ${filterEnabled}`);
};

const SetURLBrowserSource = async (inputName, url) => {
    if (!inputName || !url) {
        return HandleError('Input name and URL are required');
    }
    await PerformOBSCall('SetInputSettings', {
        inputName,
        inputSettings: { url },
    }, `Source '${inputName}' URL set to ${url}`);
};

const connectOBS = async () => {
    if (IsConnected()) return;
    const { url, pass } = obsSettings();
    try {
        const { obsWebSocketVersion, negotiatedRpcVersion } = await obs.connect(url, pass, { rpcVersion: 1 });
        console.log(`Connected to OBS WebSocket version ${obsWebSocketVersion} (RPC ${negotiatedRpcVersion})`);
    } catch (err) {
        HandleError('Failed to connect to OBS', err);
    }
    document.dispatchEvent(new CustomEvent('obs-connection', { detail: IsConnected() }));
};

const disconnectOBS = async () => {
    if (obs.socket) await obs.disconnect();
};

obs.on('ConnectionClosed', () => document.dispatchEvent(new CustomEvent('obs-connection', { detail: false })));

window.addEventListener('load', () => connectOBS());
