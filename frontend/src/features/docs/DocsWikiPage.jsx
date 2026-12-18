import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Plus, Save, Trash2, Search, Eye, Edit3, FolderKanban } from 'lucide-react';
import DOMPurify from 'dompurify';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axiosClient';
import { useConfirm } from '../../context/ConfirmContext';

export default function DocsWikiPage() {
  const { confirm } = useConfirm();
  const [searchParams] = useSearchParams();
  const qc = useQueryClient();

  const [filterTaskId, setFilterTaskId] = useState('');
  const [search, setSearch] = useState('');
  const [selectedDocId, setSelectedDocId] = useState(null);
  const [title, setTitle] = useState('');
  const [taskId, setTaskId] = useState('');
  const [contentHtml, setContentHtml] = useState('');
  const [previewMode, setPreviewMode] = useState('split'); // 'edit' | 'split' | 'preview'

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['workspace-docs', filterTaskId],
    queryFn: async () =>
      (await apiClient.get('/docs', { params: { taskId: filterTaskId || undefined } })).data,
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['docs-projects-lookup'],
    queryFn: async () => (await apiClient.get('/projects')).data,
  });

  useEffect(() => {
    const urlDocId = searchParams.get('docId');
    if (urlDocId && docs.length > 0) {
      const found = docs.find((d) => d.docId === Number(urlDocId));
      if (found) loadDoc(found);
    } else if (!selectedDocId && docs.length > 0 && !title) {
      loadDoc(docs[0]);
    }
  }, [docs, searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadDoc = (doc) => {
    setSelectedDocId(doc.docId);
    setTitle(doc.title || '');
    setTaskId(doc.taskId ? String(doc.taskId) : '');
    setContentHtml(doc.contentHtml || '');
  };

  const startNewDoc = () => {
    setSelectedDocId(null);
    setTitle('');
    setTaskId(filterTaskId || '');
    setContentHtml('<h2>Overview</h2>\n<p>Document goals, decisions, and SOP steps here...</p>');
  };

  const insertSnippet = (snippet) => {
    setContentHtml((prev) => `${prev}${prev ? '\n' : ''}${snippet}`);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Please enter a document title.');
      return;
    }
    try {
      const res = await apiClient.post('/docs', {
        docId: selectedDocId,
        taskId: taskId ? Number(taskId) : null,
        title: title.trim(),
        contentHtml,
      });
      setSelectedDocId(res.data.docId);
      toast.success('Document saved!');
      qc.invalidateQueries({ queryKey: ['workspace-docs'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save document.');
    }
  };

  const handleDelete = async (docId) => {
    const ok = await confirm({ title: 'Delete Wiki Page', message: 'Delete this document permanently?', confirmText: 'Delete' });
    if (!ok) return;
    try {
      await apiClient.delete(`/docs/${docId}`);
      toast.success('Document deleted.');
      if (selectedDocId === docId) startNewDoc();
      qc.invalidateQueries({ queryKey: ['workspace-docs'] });
    } catch {
      toast.error('Could not delete document.');
    }
  };

  const visibleDocs = docs.filter((d) =>
    !search.trim() ||
    d.title.toLowerCase().includes(search.toLowerCase()) ||
    (d.taskName || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page-stack">
      <div className="sf-card-glass page-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Collaborative Docs &amp; Knowledge Wiki</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Write SOPs, meeting notes, and technical specs linked directly to your client projects
          </p>
        </div>
        <button type="button" className="sf-btn sf-btn-primary" onClick={startNewDoc}>
          <Plus size={16} /> New Wiki Page
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 16, alignItems: 'start' }}>
        {/* Left Sidebar: Document Tree */}
        <div className="sf-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <select className="sf-select" value={filterTaskId} onChange={(e) => setFilterTaskId(e.target.value)}>
            <option value="">All Workspace &amp; Project Docs</option>
            {projects.map((p) => (
              <option key={p.taskId} value={p.taskId}>{p.taskName}</option>
            ))}
          </select>

          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-muted)' }} />
            <input
              className="sf-input"
              style={{ paddingLeft: 32 }}
              placeholder="Search pages..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: '62vh', overflowY: 'auto' }}>
            {isLoading ? (
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: 10 }}>Loading pages...</div>
            ) : visibleDocs.length === 0 ? (
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: 12, textAlign: 'center' }}>
                No documents yet. Click &quot;New Wiki Page&quot; to create one!
              </div>
            ) : (
              visibleDocs.map((d) => {
                const active = selectedDocId === d.docId;
                return (
                  <div
                    key={d.docId}
                    onClick={() => loadDoc(d)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      cursor: 'pointer',
                      background: active ? 'rgba(113,189,67,0.14)' : 'var(--bg-disabled)',
                      border: active ? '1px solid #71BD43' : '1px solid transparent',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 8,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <FileText size={13} color={active ? '#71BD43' : '#18A5DD'} />
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.title}</span>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
                        {d.taskName ? `📁 ${d.taskName}` : '🌐 Workspace Wiki'} · {new Date(d.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleDelete(d.docId); }}
                      style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 2 }}
                      title="Delete page"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Editor & Live Preview */}
        <form onSubmit={handleSave} className="sf-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <input
              className="sf-input"
              style={{ flex: '1 1 260px', fontSize: 17, fontWeight: 800 }}
              placeholder="Page Title (e.g. Deployment Playbook, Client Onboarding SOP)..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <FolderKanban size={15} color="#18A5DD" />
                <select className="sf-select" style={{ width: 200 }} value={taskId} onChange={(e) => setTaskId(e.target.value)}>
                  <option value="">Workspace-Wide Wiki</option>
                  {projects.map((p) => (
                    <option key={p.taskId} value={p.taskId}>{p.taskName}</option>
                  ))}
                </select>
              </div>

              <button type="submit" className="sf-btn sf-btn-primary sf-btn-sm">
                <Save size={14} /> Save Page
              </button>
            </div>
          </div>

          {/* Formatting Helper Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingBottom: 8, borderBottom: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => insertSnippet('<h2>Section Heading</h2>')}>H2</button>
              <button type="button" className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => insertSnippet('<h3>Subheading</h3>')}>H3</button>
              <button type="button" className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => insertSnippet('<strong>Bold text</strong>')}>Bold</button>
              <button type="button" className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => insertSnippet('<ul>\n  <li>Action item 1</li>\n  <li>Action item 2</li>\n</ul>')}>• Bullet List</button>
              <button type="button" className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => insertSnippet('<blockquote><strong>Tip:</strong> Key project decision or note.</blockquote>')}>Callout</button>
              <button type="button" className="sf-btn sf-btn-secondary sf-btn-sm" onClick={() => insertSnippet('<pre><code>// Code or command snippet</code></pre>')}>Code</button>
            </div>

            <div style={{ display: 'flex', gap: 4 }}>
              {[
                { id: 'edit', label: 'Editor', icon: Edit3 },
                { id: 'split', label: 'Split', icon: FileText },
                { id: 'preview', label: 'Reader', icon: Eye },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={`sf-btn sf-btn-sm ${previewMode === m.id ? 'sf-btn-primary' : 'sf-btn-secondary'}`}
                    onClick={() => setPreviewMode(m.id)}
                  >
                    <Icon size={13} /> {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: previewMode === 'split' ? '1fr 1fr' : '1fr',
              gap: 14,
              minHeight: 380,
            }}
          >
            {previewMode !== 'preview' && (
              <textarea
                className="sf-textarea"
                style={{ minHeight: 380, fontFamily: 'monospace', fontSize: 13 }}
                placeholder="Write rich HTML or structured notes..."
                value={contentHtml}
                onChange={(e) => setContentHtml(e.target.value)}
              />
            )}

            {previewMode !== 'edit' && (
              <div
                style={{
                  padding: 18,
                  borderRadius: 12,
                  background: 'var(--bg-disabled)',
                  border: '1px solid var(--border)',
                  minHeight: 380,
                  lineHeight: 1.65,
                  fontSize: 14,
                }}
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(contentHtml || '<p style="color:var(--text-muted)">Live preview appears here...</p>'),
                }}
              />
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
