import { useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Upload, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';

export default function DocumentsPage() {
  const qc = useQueryClient();
  const fileRef = useRef(null);

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: async () => (await apiClient.get('/documents')).data,
  });

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('File', file);
    try {
      await apiClient.post('/documents/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Document uploaded securely.');
      qc.invalidateQueries({ queryKey: ['documents'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    }
    e.target.value = '';
  };

  const handleDownload = async (doc) => {
    try {
      const res = await apiClient.get(`/documents/${doc.documentId}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalName;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Download failed.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="sf-card-glass" style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Document Library</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Tenant-isolated authenticated document storage (PDF, images, Excel, Word)</p>
        </div>
        <div>
          <input ref={fileRef} type="file" hidden onChange={handleUpload} />
          <button className="sf-btn sf-btn-primary" onClick={() => fileRef.current?.click()}>
            <Upload size={15} /> Upload Document
          </button>
        </div>
      </div>

      <div className="sf-table-wrap">
        <table className="sf-table">
          <thead><tr><th>Document</th><th>Type</th><th>Size</th><th>Uploaded</th><th>Action</th></tr></thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 30 }}>Loading...</td></tr>
            ) : docs.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)' }}>No documents uploaded yet.</td></tr>
            ) : (
              docs.map((d) => (
                <tr key={d.documentId}>
                  <td style={{ fontWeight: 600 }}><FileText size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />{d.originalName}</td>
                  <td>{d.mimeType}</td>
                  <td>{(d.sizeBytes / 1024).toFixed(1)} KB</td>
                  <td>{new Date(d.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => handleDownload(d)}>
                      <Download size={13} /> Download
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
