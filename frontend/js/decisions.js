const DecisionManager = {
    campaign: null,

    setCampaign(campaign) {
        this.campaign = campaign;
        this.updateCounts();
        document.getElementById('decision-summary').style.display = 'flex';
    },

    async setDecision(creatorId, status, btnEl) {
        if (!this.campaign) {
            App.toast('Please select a campaign first', 'error');
            return;
        }

        const decisions = this.campaign.decisions || {};
        const currentStatus = this.getCreatorStatus(creatorId);

        const newStatus = currentStatus === status ? 'none' : status;

        try {
            const updatedCampaign = await API.setDecision(this.campaign.id, creatorId, newStatus);
            this.campaign = updatedCampaign;
            CampaignManager.refreshActiveCampaign(updatedCampaign);

            this.updateCardState(creatorId, newStatus);
            this.updateCounts();

            const statusLabel = newStatus === 'none' ? 'cleared' : newStatus;
            App.toast(`Creator ${statusLabel}`, 'success');
        } catch (e) {
            App.toast('Failed to update decision', 'error');
        }
    },

    getCreatorStatus(creatorId) {
        if (!this.campaign || !this.campaign.decisions) return 'none';
        const d = this.campaign.decisions;
        if ((d.shortlisted || []).includes(creatorId)) return 'shortlisted';
        if ((d.backup || []).includes(creatorId)) return 'backup';
        if ((d.rejected || []).includes(creatorId)) return 'rejected';
        return 'none';
    },

    updateCardState(creatorId, status) {
        const card = document.querySelector(`.creator-card[data-id="${creatorId}"]`);
        if (!card) return;

        card.classList.remove('shortlisted', 'backup', 'rejected');
        if (status !== 'none') {
            card.classList.add(status);
        }

        const buttons = card.querySelectorAll('.btn-decision');
        buttons.forEach(btn => {
            btn.classList.remove('active');
            if (status === 'shortlisted' && btn.classList.contains('btn-shortlist')) btn.classList.add('active');
            if (status === 'backup' && btn.classList.contains('btn-backup')) btn.classList.add('active');
            if (status === 'rejected' && btn.classList.contains('btn-reject')) btn.classList.add('active');
        });
    },

    updateCounts() {
        if (!this.campaign || !this.campaign.decisions) return;
        const d = this.campaign.decisions;
        document.getElementById('count-shortlisted').textContent = (d.shortlisted || []).length;
        document.getElementById('count-backup').textContent = (d.backup || []).length;
        document.getElementById('count-rejected').textContent = (d.rejected || []).length;
    }
};
