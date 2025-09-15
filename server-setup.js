// Rapid Fire Quiz Platform - Server Setup for 100+ Users
// This file provides backend integration for production deployment

class RapidFireServer {
    constructor() {
        this.apiUrl = 'https://your-api-domain.com/api'; // Replace with your actual API
        this.isOnline = navigator.onLine;
        this.syncQueue = [];
        this.maxRetries = 3;
        
        this.init();
    }

    init() {
        // Monitor online/offline status
        window.addEventListener('online', () => this.handleOnline());
        window.addEventListener('offline', () => this.handleOffline());
        
        // Start periodic sync
        setInterval(() => this.syncData(), 30000); // Sync every 30 seconds
    }

    // Data synchronization for multiple users
    async syncData() {
        if (!this.isOnline) return;

        try {
            // Sync participants
            await this.syncParticipants();
            
            // Sync leaderboard
            await this.syncLeaderboard();
            
            // Sync quizzes
            await this.syncQuizzes();
            
            console.log('Data synchronized successfully');
        } catch (error) {
            console.error('Sync failed:', error);
            this.queueForSync();
        }
    }

    async syncParticipants() {
        const localParticipants = JSON.parse(localStorage.getItem('rapidFireParticipants') || '[]');
        const serverParticipants = await this.fetchFromServer('/participants');
        
        // Merge and deduplicate
        const mergedParticipants = this.mergeArrays(localParticipants, serverParticipants, 'id');
        localStorage.setItem('rapidFireParticipants', JSON.stringify(mergedParticipants));
        
        // Upload local changes
        const localChanges = localParticipants.filter(p => !p.synced);
        if (localChanges.length > 0) {
            await this.uploadToServer('/participants', localChanges);
            this.markAsSynced(localChanges);
        }
    }

    async syncLeaderboard() {
        const localLeaderboard = JSON.parse(localStorage.getItem('rapidFireLeaderboard') || '[]');
        const serverLeaderboard = await this.fetchFromServer('/leaderboard');
        
        // Merge leaderboard data
        const mergedLeaderboard = this.mergeArrays(localLeaderboard, serverLeaderboard, 'userId');
        mergedLeaderboard.sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            return a.timeTaken - b.timeTaken;
        });
        
        localStorage.setItem('rapidFireLeaderboard', JSON.stringify(mergedLeaderboard));
    }

    async syncQuizzes() {
        const localQuizzes = JSON.parse(localStorage.getItem('rapidFireQuizzes') || '[]');
        const serverQuizzes = await this.fetchFromServer('/quizzes');
        
        // Merge quizzes (server takes precedence for admin-created quizzes)
        const mergedQuizzes = this.mergeArrays(localQuizzes, serverQuizzes, 'id');
        localStorage.setItem('rapidFireQuizzes', JSON.stringify(mergedQuizzes));
    }

    // API communication methods
    async fetchFromServer(endpoint) {
        const response = await fetch(`${this.apiUrl}${endpoint}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.getAuthToken()}`
            }
        });
        
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return await response.json();
    }

    async uploadToServer(endpoint, data) {
        const response = await fetch(`${this.apiUrl}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.getAuthToken()}`
            },
            body: JSON.stringify(data)
        });
        
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return await response.json();
    }

    // Utility methods
    mergeArrays(local, server, key) {
        const merged = [...server];
        const serverKeys = new Set(server.map(item => item[key]));
        
        local.forEach(item => {
            if (!serverKeys.has(item[key])) {
                merged.push(item);
            }
        });
        
        return merged;
    }

    markAsSynced(items) {
        items.forEach(item => item.synced = true);
    }

    queueForSync() {
        // Queue failed operations for retry
        this.syncQueue.push({
            timestamp: Date.now(),
            retries: 0
        });
    }

    getAuthToken() {
        return localStorage.getItem('rapidFireAuthToken') || 'demo-token';
    }

    handleOnline() {
        this.isOnline = true;
        console.log('Back online - syncing data...');
        this.syncData();
    }

    handleOffline() {
        this.isOnline = false;
        console.log('Offline - data will sync when connection is restored');
    }

    // Real-time updates using WebSocket (optional)
    connectWebSocket() {
        const ws = new WebSocket('wss://your-websocket-domain.com/quiz');
        
        ws.onopen = () => {
            console.log('WebSocket connected');
            ws.send(JSON.stringify({ type: 'subscribe', channel: 'leaderboard' }));
        };
        
        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            this.handleRealtimeUpdate(data);
        };
        
        ws.onclose = () => {
            console.log('WebSocket disconnected - attempting reconnect...');
            setTimeout(() => this.connectWebSocket(), 5000);
        };
    }

    handleRealtimeUpdate(data) {
        switch (data.type) {
            case 'leaderboard_update':
                this.updateLeaderboardDisplay(data.payload);
                break;
            case 'participant_joined':
                this.updateParticipantCount(data.payload);
                break;
            case 'quiz_updated':
                this.reloadQuizData(data.payload);
                break;
        }
    }
}

// Initialize server integration
const rapidFireServer = new RapidFireServer();
