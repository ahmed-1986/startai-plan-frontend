import React, { useState } from 'react'
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const API = import.meta.env.VITE_API || 'http://localhost:8000'

// قوالب القطاعات
const TEMPLATES = {
  'Retail': ['Problem', 'Solution', 'Customer Segments', 'Channels', 'Monetization', '90-day roadmap'],
  'EduTech': ['Problem in Learning', 'Solution (AI tutor)', 'ICP', 'Acquisition', 'Pricing', 'Metrics', 'Roadmap'],
  'Health': ['Regulatory notes', 'Problem', 'Solution', 'Clinical Safety', 'Monetization', 'Roadmap'],
  'SaaS B2B': ['Pain Points', 'Value Proposition', 'ICP (Firmographics)', 'Go-to-Market', 'Pricing Tiers', 'KPIs', 'Roadmap'],
  'FinTech': ['Market Gap', 'Solution', 'Regulatory Compliance', 'Security', 'Revenue Model', 'Roadmap'],
  'Logistics': ['Supply Chain Problem', 'Tech Solution', 'Market Size', 'Operations', 'Monetization', 'Roadmap']
}

export default function App() {
  const [title, setTitle] = useState('')
  const [sector, setSector] = useState('Retail')
  const [description, setDescription] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [projects, setProjects] = useState([])
  const [showHistory, setShowHistory] = useState(false)
  const [toast, setToast] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  // تحقق الحقول
  const validateFields = () => {
    const errors = {}
    if (!title || title.length < 3 || title.length > 80) {
      errors.title = 'اسم المشروع مطلوب (3-80 حرف)'
    }
    if (!sector) {
      errors.sector = 'القطاع مطلوب'
    }
    if (!description || description.length < 20) {
      errors.description = 'الوصف مطلوب (20 حرف على الأقل)'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  // نسخ الخطة للحافظة
  const copyPlan = async () => {
    if (!result?.plan_markdown) return
    try {
      await navigator.clipboard.writeText(result.plan_markdown || "")
      setToast("تم نسخ الخطة")
      setTimeout(() => setToast(''), 3000)
    } catch (err) {
      setToast("خطأ في النسخ")
      setTimeout(() => setToast(''), 3000)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    
    // تحقق الحقول
    if (!validateFields()) {
      setError('يرجى تصحيح الأخطاء أعلاه')
      return
    }

    setLoading(true); setError(''); setResult(null)
    try {
      const r = await fetch(`${API}/api/generate`, {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ title, sector, description })
      })
      if(!r.ok) throw new Error('خطأ في الاتصال بالـ API')
      const data = await r.json()
      setResult({
        id: data.id,
        title: data.title,
        plan_markdown: data.plan_markdown || '—',
        plan_html: data.plan_html || data.plan_markdown || '—'
      })
      // تحديث قائمة المشاريع
      loadProjects()
      setToast('تم توليد الخطة بنجاح')
      setTimeout(() => setToast(''), 3000)
    } catch (err) {
      setError(err.message || 'حدث خطأ غير متوقع')
    } finally {
      setLoading(false)
    }
  }

  // إعادة التوليد
  const regenerate = async () => {
    if (!result) return
    await submit({ preventDefault: () => {} })
  }

  // تحميل قائمة المشاريع المحفوظة
  const loadProjects = async () => {
    try {
      const r = await fetch(`${API}/api/projects`)
      if (r.ok) {
        const data = await r.json()
        setProjects(data)
      }
    } catch (err) {
      console.error('خطأ في تحميل المشاريع:', err)
    }
  }

  // تحميل مشروع محدد
  const loadProject = async (projectId) => {
    try {
      const r = await fetch(`${API}/api/projects/${projectId}`)
      if (r.ok) {
        const data = await r.json()
        setResult({
          id: data.id,
          title: data.title,
          plan_markdown: data.plan_markdown,
          plan_html: data.plan_html
        })
        setTitle(data.title)
        setSector(data.sector)
        setDescription(data.description)
      }
    } catch (err) {
      setError('خطأ في تحميل المشروع')
    }
  }

  // حذف مشروع
  const deleteProject = async (projectId) => {
    if (!confirm('هل أنت متأكد من حذف هذا المشروع؟')) return
    try {
      const r = await fetch(`${API}/api/projects/${projectId}`, { method: 'DELETE' })
      if (r.ok) {
        loadProjects()
        if (result?.id === projectId) {
          setResult(null)
        }
      }
    } catch (err) {
      setError('خطأ في حذف المشروع')
    }
  }

  // تحميل المشاريع عند بدء التطبيق
  React.useEffect(() => {
    loadProjects()
  }, [])

  // وظيفة تحميل ملف Markdown بتاريخ
  const downloadMarkdown = () => {
    if (!result?.plan_markdown) return
    const date = new Date().toISOString().slice(0,10).replace(/-/g, '')
    const filename = `${date}_${result.title || 'خطة_المشروع'}.md`
    const blob = new Blob([result.plan_markdown], { type: "text/markdown;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  // وظيفة حفظ كـ PDF محسّنة
  const printHTML = () => {
    if (!result?.plan_html && !result?.plan_markdown) return
    const date = new Date().toISOString().slice(0,10).replace(/-/g, '')
    const filename = `${date}_${result.title || 'خطة_المشروع'}.pdf`
    
    const w = window.open("", "_blank")
    w.document.write(`
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="utf-8">
        <title>${result.title || 'خطة المشروع'}</title>
        <style>
          @page { 
            margin: 18mm; 
            @top-center {
              content: "StartAI Plan — ${result.title || ''}"; 
              font-size: 12px; 
              color: #555;
            }
            @bottom-center {
              content: counter(page);
              font-size: 12px;
              color: #555;
            }
          }
          body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            line-height: 1.8; 
            margin: 0;
            color: #333;
            direction: rtl;
            text-align: right;
          }
          header, footer {
            width: 100%;
            color: #555;
            font-size: 12px;
            text-align: center;
            padding: 10px 0;
          }
          header {
            position: fixed;
            top: -10mm;
            border-bottom: 1px solid #ddd;
          }
          footer {
            position: fixed;
            bottom: -10mm;
            border-top: 1px solid #ddd;
          }
          .pageno:after {
            content: counter(page);
          }
          h1, h2, h3 { 
            margin: 16px 0;
            color: #2c3e50;
            page-break-after: avoid;
          }
          h1 { font-size: 2rem; }
          h2 { font-size: 1.5rem; }
          h3 { font-size: 1.2rem; }
          ul, ol { 
            padding-inline-start: 22px;
            margin: 12px 0;
          }
          li {
            margin: 8px 0;
          }
          p {
            margin: 12px 0;
          }
          @media print {
            body { margin: 20px; }
            h1 { page-break-before: avoid; }
          }
        </style>
      </head>
      <body>
        <header>StartAI Plan — ${result.title || ''}</header>
        <footer><span class="pageno"></span></footer>
        <h1>${result.title || 'خطة المشروع'}</h1>
        ${result.plan_html || result.plan_markdown}
      </body>
      </html>
    `)
    w.document.close()
    w.focus()
    w.print()
  }

  return (
    <div className="card">
      {/* Toast notifications */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          backgroundColor: '#28a745',
          color: 'white',
          padding: '12px 20px',
          borderRadius: '6px',
          zIndex: 1000,
          fontSize: '14px'
        }}>
          {toast}
        </div>
      )}
      
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20}}>
        <h1>StartAI Plan</h1>
        <div style={{display:'flex', gap:'10px', alignItems:'center'}}>
          <a href="about.html" style={{color:'#007bff', textDecoration:'none', fontSize:'14px'}}>عن المنتج</a>
          <a href="pricing.html" style={{color:'#007bff', textDecoration:'none', fontSize:'14px'}}>الأسعار</a>
          <a href="contact.html" style={{color:'#007bff', textDecoration:'none', fontSize:'14px'}}>اتصل بنا</a>
          <button 
            onClick={() => setShowHistory(!showHistory)}
            style={{
              backgroundColor: showHistory ? '#6c757d' : '#007bff',
              color:'white',
              border:'none',
              padding:'8px 16px',
              borderRadius:'6px',
              fontSize:'14px'
            }}
          >
            {showHistory ? 'إخفاء المحفوظات' : 'عرض المحفوظات'}
          </button>
        </div>
      </div>
      
      {showHistory && (
        <div style={{marginBottom:24, padding:16, background:'#f8f9fa', borderRadius:8}}>
          <h3>المشاريع المحفوظة ({projects.length})</h3>
          {projects.length === 0 ? (
            <p>لا توجد مشاريع محفوظة بعد</p>
          ) : (
            <div style={{display:'grid', gap:'8px'}}>
              {projects.map(project => (
                <div key={project.id} style={{
                  display:'flex', 
                  justifyContent:'space-between', 
                  alignItems:'center',
                  padding:'8px 12px',
                  background:'white',
                  borderRadius:'6px',
                  border:'1px solid #dee2e6'
                }}>
                  <div>
                    <strong>{project.title}</strong>
                    <small style={{display:'block', color:'#6c757d'}}>{project.sector}</small>
                  </div>
                  <div style={{display:'flex', gap:'8px'}}>
                    <button 
                      onClick={() => loadProject(project.id)}
                      style={{
                        backgroundColor:'#28a745',
                        color:'white',
                        border:'none',
                        padding:'4px 8px',
                        borderRadius:'4px',
                        fontSize:'12px'
                      }}
                    >
                      تحميل
                    </button>
                    <button 
                      onClick={() => deleteProject(project.id)}
                      style={{
                        backgroundColor:'#dc3545',
                        color:'white',
                        border:'none',
                        padding:'4px 8px',
                        borderRadius:'4px',
                        fontSize:'12px'
                      }}
                    >
                      حذف
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <form onSubmit={submit} className="row">
        <div className="row">
          <label>اسم المشروع</label>
          <input 
            value={title} 
            onChange={e => {
              setTitle(e.target.value)
              if (fieldErrors.title) {
                setFieldErrors(prev => ({...prev, title: ''}))
              }
            }} 
            placeholder="مثلاً: متجر إلكتروني للمنتجات المحلية"
            style={{
              borderColor: fieldErrors.title ? '#dc3545' : '#ccc'
            }}
            required 
          />
          {fieldErrors.title && <small style={{color:'#dc3545', fontSize:'12px'}}>{fieldErrors.title}</small>}
        </div>
        <div className="row">
          <label>القطاع</label>
          <select 
            value={sector} 
            onChange={e => {
              setSector(e.target.value)
              if (fieldErrors.sector) {
                setFieldErrors(prev => ({...prev, sector: ''}))
              }
            }}
            style={{
              borderColor: fieldErrors.sector ? '#dc3545' : '#ccc',
              padding: '8px',
              borderRadius: '4px',
              border: '1px solid #ccc'
            }}
          >
            {Object.keys(TEMPLATES).map(sectorName => (
              <option key={sectorName} value={sectorName}>{sectorName}</option>
            ))}
          </select>
          {fieldErrors.sector && <small style={{color:'#dc3545', fontSize:'12px'}}>{fieldErrors.sector}</small>}
        </div>
        <div className="row">
          <label>وصن مختصر</label>
          <textarea 
            rows={5} 
            value={description} 
            onChange={e => {
              setDescription(e.target.value)
              if (fieldErrors.description) {
                setFieldErrors(prev => ({...prev, description: ''}))
              }
            }}
            placeholder="صف المشكلة التي يحلها مشروعك والسوق المستهدف (على الأقل 20 حرف)"
            style={{
              borderColor: fieldErrors.description ? '#dc3545' : '#ccc'
            }}
          />
          {fieldErrors.description && <small style={{color:'#dc3545', fontSize:'12px'}}>{fieldErrors.description}</small>}
        </div>
        <button disabled={loading} style={{
          opacity: loading ? 0.6 : 1,
          cursor: loading ? 'not-allowed' : 'pointer'
        }}>
          {loading ? (
            <span>
              <span style={{display:'inline-block', width:'16px', height:'16px', border:'2px solid #fff', borderTop:'2px solid transparent', borderRadius:'50%', animation:'spin 1s linear infinite', marginRight:'8px'}}></span>
              جارٍ التوليد…
            </span>
          ) : 'ولّد الخطة'}
        </button>
      </form>

      {error && <p style={{color:'#b00020', marginTop:12}}>⚠️ {error}</p>}
      
      {result && (
        <>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:24, flexWrap:'wrap', gap:'12px'}}>
            <h2>خطة المشروع: {result.title}</h2>
            <div className="action-buttons" style={{display:'flex', gap:'8px', flexWrap:'wrap'}}>
              <button 
                onClick={regenerate}
                disabled={loading}
                style={{
                  backgroundColor:'#6f42c1',
                  color:'white',
                  border:'none',
                  padding:'8px 16px',
                  borderRadius:'6px',
                  fontSize:'14px',
                  opacity: loading ? 0.6 : 1
                }}
              >
                {loading ? 'جارٍ...' : '🔄 إعادة توليد'}
              </button>
              <button 
                onClick={copyPlan}
                style={{
                  backgroundColor:'#17a2b8',
                  color:'white',
                  border:'none',
                  padding:'8px 16px',
                  borderRadius:'6px',
                  fontSize:'14px'
                }}
              >
                📋 نسخ الخطة
              </button>
              <button 
                onClick={downloadMarkdown}
                style={{
                  backgroundColor:'#28a745',
                  color:'white',
                  border:'none',
                  padding:'8px 16px',
                  borderRadius:'6px',
                  fontSize:'14px'
                }}
              >
                📄 تحميل Markdown
              </button>
              <button 
                onClick={printHTML}
                style={{
                  backgroundColor:'#dc3545',
                  color:'white',
                  border:'none',
                  padding:'8px 16px',
                  borderRadius:'6px',
                  fontSize:'14px'
                }}
              >
                📋 حفظ كـ PDF
              </button>
            </div>
          </div>
          
          <div className="markdown-content" style={{
            padding: '20px',
            backgroundColor: '#fafafa',
            borderRadius: '8px',
            marginTop: '16px',
            border: '1px solid #e1e1e1'
          }}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {result.plan_markdown}
            </ReactMarkdown>
          </div>
        </>
      )}
      
      {/* Add spinner CSS */}
      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .markdown-content h1 {
          color: #2c3e50;
          border-bottom: 3px solid #3498db;
          padding-bottom: 10px;
          margin-bottom: 20px;
        }
        .markdown-content h2 {
          color: #34495e;
          border-bottom: 2px solid #95a5a6;
          padding-bottom: 8px;
          margin: 24px 0 16px 0;
        }
        .markdown-content h3 {
          color: #7f8c8d;
          margin: 20px 0 12px 0;
        }
        .markdown-content ul, .markdown-content ol {
          padding-inline-start: 30px;
          line-height: 1.8;
        }
        .markdown-content li {
          margin: 8px 0;
        }
        .markdown-content p {
          line-height: 1.7;
          margin: 12px 0;
        }
        .markdown-content strong {
          color: #2c3e50;
          font-weight: 600;
        }
        .markdown-content table {
          width: 100%;
          border-collapse: collapse;
          margin: 16px 0;
        }
        .markdown-content th, .markdown-content td {
          border: 1px solid #ddd;
          padding: 12px;
          text-align: right;
        }
        .markdown-content th {
          background-color: #f8f9fa;
          font-weight: 600;
        }
      `}</style>
    </div>
  )
}
