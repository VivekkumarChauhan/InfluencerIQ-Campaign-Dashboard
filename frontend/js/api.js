const API = {
    BASE: '',

    async request(method, path, body = null) {
        const options = {
            method,
            headers: { 'Content-Type': 'application/json' }
        };
        if (body) {
            options.body = JSON.stringify(body);
        }
        const response = await fetch(`${this.BASE}${path}`, options);
        if (!response.ok) {
            const err = await response.json().catch(() => ({ detail: 'Request failed' }));
            throw new Error(err.detail || 'Request failed');
        }
        return response.json();
    },

    getCampaigns() {
        return this.request('GET', '/api/campaigns');
    },

    createCampaign(data) {
        return this.request('POST', '/api/campaigns', data);
    },

    getCampaign(id) {
        return this.request('GET', `/api/campaigns/${id}`);
    },

    updateCampaign(id, data) {
        return this.request('PUT', `/api/campaigns/${id}`, data);
    },

    deleteCampaign(id) {
        return this.request('DELETE', `/api/campaigns/${id}`);
    },

    setDecision(campaignId, creatorId, status) {
        return this.request('POST', `/api/campaigns/${campaignId}/decisions`, {
            creator_id: creatorId,
            status
        });
    },

    getCreators(params = {}) {
        const query = new URLSearchParams();
        Object.entries(params).forEach(([key, val]) => {
            if (val !== null && val !== undefined && val !== '') {
                query.append(key, val);
            }
        });
        const qs = query.toString();
        return this.request('GET', `/api/creators${qs ? '?' + qs : ''}`);
    },

    getNiches() {
        return this.request('GET', '/api/creators/niches');
    },

    getPlatforms() {
        return this.request('GET', '/api/creators/platforms');
    },

    getAIStatus() {
        return this.request('GET', '/api/ai/status');
    },

    getRecommendations(campaignId, topN = 10) {
        return this.request('POST', '/api/ai/recommend', {
            campaign_id: campaignId,
            top_n: topN
        });
    },

    detectIssues(creatorIds = null) {
        return this.request('POST', '/api/ai/detect-issues', {
            creator_ids: creatorIds
        });
    }
};
