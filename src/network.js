import * as signalR from '@microsoft/signalr';

const SERVER_URL = 'http://localhost:5023/gamehub';

let connection = null;
let myConnectionId = null;

const callbacks = {
    onJoinSuccess: null,
    onJoinFailed: null,
    onPlayerJoined: null,
    onPlayerMoved: null,
    onPlayerLeft: null,
    onTileHit: null,
    onEnemyKilled: null,
    onFireballSpawned: null
};

export function getConnectionId() {
    return myConnectionId;
}

export async function connect() {
    connection = new signalR.HubConnectionBuilder()
        .withUrl(SERVER_URL)
        .withAutomaticReconnect()
        .configureLogging(signalR.LogLevel.Warning)
        .build();

    // Register handlers
    connection.on('JoinSuccess', (connectionId, players) => {
        myConnectionId = connectionId;
        if (callbacks.onJoinSuccess) callbacks.onJoinSuccess(connectionId, players);
    });

    connection.on('JoinFailed', (reason) => {
        if (callbacks.onJoinFailed) callbacks.onJoinFailed(reason);
    });

    connection.on('PlayerJoined', (playerData) => {
        if (callbacks.onPlayerJoined) callbacks.onPlayerJoined(playerData);
    });

    connection.on('PlayerMoved', (connId, x, y, vx, vy, isBig, isFire, isInvincible, direction, isAlive) => {
        if (callbacks.onPlayerMoved) callbacks.onPlayerMoved(connId, { x, y, vx, vy, isBig, isFire, isInvincible, direction, isAlive });
    });

    connection.on('FireballSpawned', (connId, x, y, direction) => {
        if (callbacks.onFireballSpawned) callbacks.onFireballSpawned(connId, x, y, direction);
    });

    connection.on('PlayerLeft', (connId) => {
        if (callbacks.onPlayerLeft) callbacks.onPlayerLeft(connId);
    });

    connection.on('TileHit', (col, row, newTileType) => {
        if (callbacks.onTileHit) callbacks.onTileHit(col, row, newTileType);
    });

    connection.on('EnemyKilled', (entityIndex) => {
        if (callbacks.onEnemyKilled) callbacks.onEnemyKilled(entityIndex);
    });

    await connection.start();
    console.log('[Network] Connected to SignalR');
}

export async function joinRoom(roomId, character, playerName) {
    if (!connection) return;
    await connection.invoke('JoinRoom', roomId, character, playerName);
}

export function sendPosition(x, y, vx, vy, isBig, isFire, isInvincible, direction, isAlive) {
    if (!connection) return;
    connection.invoke('SendPosition', x, y, vx, vy, isBig, isFire, isInvincible, direction, isAlive).catch(() => { });
}

export function sendFireball(x, y, direction) {
    if (!connection) return;
    connection.invoke('SendFireball', x, y, direction).catch(() => { });
}

export function sendTileHit(col, row, newTileType) {
    if (!connection) return;
    connection.invoke('SendTileHit', col, row, newTileType).catch(() => { });
}

export function sendEnemyKill(entityIndex) {
    if (!connection) return;
    connection.invoke('SendEnemyKill', entityIndex).catch(() => { });
}

export function on(event, callback) {
    if (callbacks.hasOwnProperty('on' + event.charAt(0).toUpperCase() + event.slice(1))) {
        callbacks['on' + event.charAt(0).toUpperCase() + event.slice(1)] = callback;
    }
}
