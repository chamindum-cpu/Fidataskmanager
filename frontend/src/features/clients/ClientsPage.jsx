import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, Mail, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';

export default function ClientsPage() {
  const qc = useQueryClient();
  const [selectedClient, setSelectedClient] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [clientName, setClientName] = useState('');
  const [address, setAddress] = useState('');
  const [contactForm, setContactForm] = useState({ fullName: '', email: '' });

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: async () => (await apiClient.get('/clients')).data,
  });

  const { data: contacts = [] } = useQuery({
    queryKey: ['client-contacts', selectedClient?.clientId],
    enabled: Boolean(selectedClient),
    queryFn: async () => (await apiClient.get(`/clients/${selectedClient.clientId}/contacts`)).data,
  });

  const handleAddClient = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/clients', { clientName, address });
      toast.success('Client added.');
      setClientName('');
      setAddress('');
      setShowAdd(false);
      qc.invalidateQueries({ queryKey: ['clients'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add client.');
    }
  };

  const handleAddContact = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post(`/clients/${selectedClient.clientId}/contacts`, contactForm);
      toast.success('Contact added.');
      setContactForm({ fullName: '', email: '' });
      qc.invalidateQueries({ queryKey: ['client-contacts', selectedClient.clientId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add contact.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="sf-card-glass" style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Clients &amp; Contacts</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Manage client companies and sign-off notification contacts</p>
        </div>
        <button className="sf-btn sf-btn-primary" onClick={() => setShowAdd(true)}><Plus size={16} /> Add Client</button>
      </div>

      <div className="split-2-col">
        <div className="sf-table-wrap">
          <table className="sf-table">
            <thead><tr><th>Client Name</th><th>Address</th><th>Action</th></tr></thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.clientId} style={{ background: selectedClient?.clientId === c.clientId ? 'var(--bg-active-blue)' : undefined }}>
                  <td style={{ fontWeight: 600 }}><Building2 size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />{c.clientName}</td>
                  <td>{c.address || '-'}</td>
                  <td><button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => setSelectedClient(c)}>Contacts</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="sf-card" style={{ padding: 18 }}>
          <h3 style={{ marginBottom: 12 }}>
            {selectedClient ? `Contacts for ${selectedClient.clientName}` : 'Select a client to view contacts'}
          </h3>
          {selectedClient && (
            <>
              <form onSubmit={handleAddContact} style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
                <input className="sf-input" style={{ flex: 1 }} placeholder="Full name" value={contactForm.fullName} onChange={(e) => setContactForm({ ...contactForm, fullName: e.target.value })} required />
                <input type="email" className="sf-input" style={{ flex: 1 }} placeholder="Email" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} required />
                <button type="submit" className="sf-btn sf-btn-primary sf-btn-sm">Add</button>
              </form>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {contacts.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>No contacts assigned yet.</div>
                ) : (
                  contacts.map((ct) => (
                    <div key={ct.contactId} style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 10, display: 'flex', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{ct.fullName}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}><Mail size={12} style={{ marginRight: 4 }} />{ct.email}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {showAdd && (
        <div className="sf-modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="sf-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="sf-modal-header">
              <h2>Add Client</h2>
              <button className="sf-icon-btn" onClick={() => setShowAdd(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAddClient} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div><label className="sf-label">Client Name *</label><input className="sf-input" value={clientName} onChange={(e) => setClientName(e.target.value)} required /></div>
              <div><label className="sf-label">Address</label><input className="sf-input" value={address} onChange={(e) => setAddress(e.target.value)} /></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="sf-btn sf-btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="sf-btn sf-btn-primary">Save Client</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
