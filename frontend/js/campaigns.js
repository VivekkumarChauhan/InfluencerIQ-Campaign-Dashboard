const CampaignManager = {
    campaigns: [],
    activeCampaign: null,
    niches: [],

    async init() {
        await this.loadNiches();
        await this.loadCampaigns();
        this.bindEvents();
        this.renderNicheSelector();
    },

    bindEvents() {
        document.getElementById('btn-create-campaign').addEventListener('click', () => this.openModal());
        document.getElementById('btn-create-campaign-empty').addEventListener('click', () => this.openModal());
        document.getElementById('modal-close').addEventListener('click', () => this.closeModal());
        document.getElementById('modal-cancel').addEventListener('click', () => this.closeModal());
        document.getElementById('campaign-form').addEventListener('submit', (e) => this.handleCreate(e));
        document.getElementById('modal-overlay').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) this.closeModal();
        });
    },

    async loadNiches() {
        try {
            const data = await API.getNiches();
            this.niches = data.niches;
        } catch (e) {
            this.niches = ['Fashion', 'Tech', 'Fitness', 'Beauty', 'Food', 'Travel', 'Gaming', 'Lifestyle'];
        }
    },

    async loadCampaigns() {
        try {
            this.campaigns = await API.getCampaigns();
            this.renderCampaigns();
            this.renderSidebarList();
        } catch (e) {
            App.toast('Failed to load campaigns', 'error');
        }
    },

    renderCampaigns() {
        const grid = document.getElementById('campaigns-grid');
        const empty = document.getElementById('campaigns-empty');

        if (this.campaigns.length === 0) {
            grid.style.display = 'none';
            empty.style.display = 'flex';
            return;
        }

        grid.style.display = 'grid';
        empty.style.display = 'none';

        grid.innerHTML = this.campaigns.map(c => {
            const shortlisted = (c.decisions?.shortlisted || []).length;
            const backup = (c.decisions?.backup || []).length;
            const rejected = (c.decisions?.rejected || []).length;
            const date = new Date(c.created_at).toLocaleDateString('en-IN', {
                day: 'numeric', month: 'short', year: 'numeric'
            });

            return `
                <div class="campaign-card" data-id="${c.id}" onclick="CampaignManager.selectCampaign('${c.id}')">
                    <div class="campaign-card-code">${c.code}</div>
                    <div class="campaign-card-name">${c.name}</div>
                    <div class="campaign-card-niches">
                        ${c.niches.map(n => `<span class="chip">${n}</span>`).join('')}
                    </div>
                    <div class="campaign-card-stats">
                        <span style="color:var(--success)">✓ ${shortlisted}</span>
                        <span style="color:var(--warning)">◆ ${backup}</span>
                        <span style="color:var(--danger)">✕ ${rejected}</span>
                    </div>
                    <div class="campaign-card-date">${date}</div>
                </div>
            `;
        }).join('');
    },

    renderSidebarList() {
        const container = document.getElementById('campaign-list-container');
        if (this.campaigns.length === 0) {
            container.innerHTML = '<div style="padding:8px 14px;font-size:0.78rem;color:var(--text-muted)">No campaigns yet</div>';
            return;
        }

        container.innerHTML = this.campaigns.map(c => `
            <button class="sidebar-campaign-item ${this.activeCampaign?.id === c.id ? 'active' : ''}"
                    onclick="CampaignManager.selectCampaign('${c.id}')">
                <span class="campaign-dot"></span>
                <span>${c.name}</span>
            </button>
        `).join('');
    },

    renderNicheSelector() {
        const selector = document.getElementById('niche-selector');
        selector.innerHTML = this.niches.map(n => `
            <div class="chip" data-niche="${n}" onclick="CampaignManager.toggleNiche(this)">${n}</div>
        `).join('');
    },

    toggleNiche(el) {
        el.classList.toggle('active');
    },

    getSelectedNiches() {
        const chips = document.querySelectorAll('#niche-selector .chip.active');
        return Array.from(chips).map(c => c.dataset.niche);
    },

    openModal() {
        document.getElementById('modal-overlay').classList.add('active');
        document.getElementById('campaign-code').value = '';
        document.getElementById('campaign-name').value = '';
        document.querySelectorAll('#niche-selector .chip').forEach(c => c.classList.remove('active'));
        document.getElementById('campaign-code').focus();
    },

    closeModal() {
        document.getElementById('modal-overlay').classList.remove('active');
    },

    async handleCreate(e) {
        e.preventDefault();
        const code = document.getElementById('campaign-code').value.trim();
        const name = document.getElementById('campaign-name').value.trim();
        const niches = this.getSelectedNiches();

        if (!code || !name) {
            App.toast('Please fill in all required fields', 'error');
            return;
        }

        if (niches.length === 0) {
            App.toast('Please select at least one niche', 'error');
            return;
        }

        try {
            const campaign = await API.createCampaign({ code, name, niches });
            this.campaigns.push(campaign);
            this.closeModal();
            this.renderCampaigns();
            this.renderSidebarList();
            App.toast(`Campaign "${name}" created!`, 'success');
        } catch (e) {
            App.toast(e.message, 'error');
        }
    },

    async selectCampaign(id) {
        try {
            this.activeCampaign = await API.getCampaign(id);
            this.renderSidebarList();

            document.getElementById('creators-view-title').textContent = this.activeCampaign.name;
            document.getElementById('creators-view-subtitle').textContent = `Campaign: ${this.activeCampaign.code} • ${this.activeCampaign.niches.join(', ')}`;

            App.switchView('creators');

            await CreatorManager.loadCreators(this.activeCampaign.niches);
            DecisionManager.setCampaign(this.activeCampaign);
            DecisionManager.updateCounts();

            AIManager.populateCampaignSelect();
        } catch (e) {
            App.toast('Failed to load campaign', 'error');
        }
    },

    refreshActiveCampaign(updatedCampaign) {
        this.activeCampaign = updatedCampaign;
        const idx = this.campaigns.findIndex(c => c.id === updatedCampaign.id);
        if (idx !== -1) {
            this.campaigns[idx] = updatedCampaign;
        }
    }
};
