const AIManager = {
    isConfigured: false,

    async init() {
        await this.checkStatus();
        this.bindEvents();
    },

    async checkStatus() {
        try {
            const status = await API.getAIStatus();
            this.isConfigured = status.configured;
            const dot = document.querySelector('#ai-status-indicator .status-dot');
            if (this.isConfigured) {
                dot.classList.add('active');
            }
        } catch (e) {
            this.isConfigured = false;
        }
    },

    bindEvents() {
        document.getElementById('ai-campaign-select').addEventListener('change', (e) => {
            document.getElementById('btn-get-recommendations').disabled = !e.target.value;
        });

        document.getElementById('btn-get-recommendations').addEventListener('click', () => {
            this.getRecommendations();
        });

        document.getElementById('btn-detect-issues').addEventListener('click', () => {
            this.detectIssues();
        });
    },

    populateCampaignSelect() {
        const select = document.getElementById('ai-campaign-select');
        const campaigns = CampaignManager.campaigns;

        select.innerHTML = '<option value="">Choose a campaign...</option>';
        campaigns.forEach(c => {
            const option = document.createElement('option');
            option.value = c.id;
            option.textContent = `${c.code} — ${c.name}`;
            if (CampaignManager.activeCampaign && c.id === CampaignManager.activeCampaign.id) {
                option.selected = true;
            }
            select.appendChild(option);
        });

        document.getElementById('btn-get-recommendations').disabled = !select.value;
    },

    async getRecommendations() {
        const campaignId = document.getElementById('ai-campaign-select').value;
        if (!campaignId) return;

        const btn = document.getElementById('btn-get-recommendations');
        const resultDiv = document.getElementById('ai-recommendations-result');

        btn.classList.add('btn-loading');
        resultDiv.innerHTML = '';

        try {
            const result = await API.getRecommendations(campaignId, 10);

            if (!result.success) {
                resultDiv.innerHTML = `
                    <div class="ai-error">${result.error}</div>
                    ${!this.isConfigured ? `
                    <div class="ai-no-config" style="margin-top:12px">
                        <p>Set your API key to enable AI features:</p>
                        <code>set OPENAI_API_KEY=your-key-here</code>
                    </div>` : ''}
                `;
                return;
            }

            const recs = result.recommendations || [];
            if (recs.length === 0) {
                resultDiv.innerHTML = '<div class="ai-summary">No recommendations generated. Try selecting a campaign with matching niches.</div>';
                return;
            }

            resultDiv.innerHTML = recs.map((rec, i) => {
                const creator = rec.creator;
                const confidenceClass = `confidence-${rec.confidence || 'medium'}`;

                return `
                    <div class="ai-recommendation-card" style="animation-delay: ${i * 0.08}s">
                        <div class="ai-rec-rank">${rec.rank || i + 1}</div>
                        <div class="ai-rec-info">
                            <div class="ai-rec-name">${creator ? creator.name : `Creator #${rec.creator_id}`}</div>
                            ${creator ? `<div style="font-size:0.75rem;color:var(--text-muted);margin-top:2px">${creator.platform} • ${CreatorManager.formatNumber(creator.followers)} followers</div>` : ''}
                            <div class="ai-rec-reason">${rec.reason}</div>
                            <span class="ai-rec-confidence ${confidenceClass}">${rec.confidence || 'medium'} confidence</span>
                        </div>
                    </div>
                `;
            }).join('');

        } catch (e) {
            resultDiv.innerHTML = `<div class="ai-error">Failed to get recommendations: ${e.message}</div>`;
        } finally {
            btn.classList.remove('btn-loading');
        }
    },

    async detectIssues() {
        const btn = document.getElementById('btn-detect-issues');
        const resultDiv = document.getElementById('ai-quality-result');

        btn.classList.add('btn-loading');
        resultDiv.innerHTML = '';

        try {
            const result = await API.detectIssues();

            if (result.summary) {
                resultDiv.innerHTML += `<div class="ai-summary">${result.summary}</div>`;
            }

            const flagged = result.flagged_creators || [];

            if (flagged.length === 0) {
                resultDiv.innerHTML += '<div class="ai-summary" style="color:var(--success)">✓ No data quality issues detected!</div>';
                return;
            }

            resultDiv.innerHTML += `
                <div style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:10px">
                    ${flagged.length} creator${flagged.length > 1 ? 's' : ''} flagged
                </div>
            `;

            resultDiv.innerHTML += flagged.map((item, i) => `
                <div class="ai-issue-card severity-${item.severity || 'medium'}" style="animation-delay: ${i * 0.06}s">
                    <div class="ai-issue-name">${item.creator_name || `Creator #${item.creator_id}`}</div>
                    <ul class="ai-issue-list">
                        ${(item.issues || []).map(issue => `<li>${issue}</li>`).join('')}
                    </ul>
                </div>
            `).join('');

            CreatorManager.setDataIssues(flagged);

        } catch (e) {
            resultDiv.innerHTML = `<div class="ai-error">Failed to analyze data: ${e.message}</div>`;
        } finally {
            btn.classList.remove('btn-loading');
        }
    }
};
