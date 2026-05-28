import React, { useState, useRef } from 'react';
import Layout from '../../components/Layout/Layout';
import { registrarAPI } from '../../services/api';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

export default function UploadStudents() {
  const { t } = useTranslation();
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const fileRef = useRef();

  const validateUploadFile = (incomingFile) => {
    if (!incomingFile) return t('registrar.chooseFile');
    if (!/\.(xlsx|xls|csv)$/i.test(incomingFile.name)) {
      return t('common.invalidFileType');
    }
    if (incomingFile.size > 10 * 1024 * 1024) {
      return t('common.fileTooLarge');
    }
    return '';
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    const validationMessage = validateUploadFile(file);
    if (validationMessage) {
      setFileError(validationMessage);
      toast.error(validationMessage);
      return;
    }
    setFileError('');
    setUploading(true);
    setResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await registrarAPI.uploadStudents(formData);
      setResult(res.data.results);
      toast.success(res.data.message);
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      toast.error(err.response?.data?.message || t('registrar.uploadFailed'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <Layout title={t('registrar.uploadStudents')}>
      <div className="row justify-content-center">
        <div className="col-lg-7">
          <div className="form-card mb-4">
            <h6 className="fw-semibold mb-3">
              <i className="bi bi-upload me-2 text-primary"></i>{t('registrar.uploadTitle')}
            </h6>

            <div className="alert alert-info small mb-4">
              <strong>{t('registrar.requiredColumns')}:</strong>
              <div className="table-responsive mt-2">
                <table className="table table-sm table-bordered mb-0" style={{ fontSize: '0.75rem' }}>
                  <thead style={{ background: '#e8edf5' }}>
                    <tr>
                      <th>student_id</th>
                      <th>first_name</th>
                      <th>father_name</th>
                      <th>grandfather_name</th>
                      <th>gender</th>
                      <th>faculty</th>
                      <th>department_name</th>
                      <th>department_code</th>
                      <th>year_of_graduation</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>BDU1404800</td>
                      <td>Tsion</td>
                      <td>Assefa</td>
                      <td>Bekele</td>
                      <td>Female</td>
                      <td>Faculty of Engineering</td>
                      <td>Aerospace Engineering</td>
                      <td>AERO</td>
                      <td>2026</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="mt-2">
                <span className="text-danger">*</span> <strong>student_id</strong>, <strong>first_name</strong>, {t('common.department').toLowerCase()} (<strong>department_name</strong> / <strong>department_code</strong>).
                <br />{t('common.password')}: <code>BDU@[student_id]</code>
              </div>
            </div>

            <form onSubmit={handleUpload}>
              <div className="mb-4">
                <label className="form-label">{t('registrar.uploadFile')} (.xlsx, .xls, .csv)</label>
                <input type="file" className="form-control" ref={fileRef}
                  accept=".xlsx,.xls,.csv"
                  onChange={e => {
                    const incomingFile = e.target.files[0];
                    const validationMessage = validateUploadFile(incomingFile);
                    setFile(incomingFile);
                    setFileError(validationMessage);
                  }} />
                {fileError && <div className="form-text text-danger">{fileError}</div>}
              </div>
              <button type="submit" className="btn btn-primary" disabled={uploading || !file}>
                {uploading ? (
                  <><span className="spinner-border spinner-border-sm me-2"></span>{t('registrar.uploading')}</>
                ) : (
                  <><i className="bi bi-cloud-upload me-2"></i>{t('registrar.uploadBtn')}</>
                )}
              </button>
            </form>
          </div>

          {/* Please Wait Overlay */}
          {uploading && (
            <div style={{
              position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)',
              zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <div style={{
                background: '#fff', borderRadius: 16, padding: '2.5rem 3rem',
                textAlign: 'center', boxShadow: '0 20px 60px rgba(0,0,0,0.25)', minWidth: 280
              }}>
                <div className="mb-3">
                  <div className="spinner-border text-primary" style={{ width: '3rem', height: '3rem' }}></div>
                </div>
                <h6 className="fw-bold mb-1" style={{ fontSize: '1.1rem' }}>{t('common.loading')}</h6>
                <p className="text-muted small mb-0">{t('registrar.processing')}</p>
              </div>
            </div>
          )}

          {result && (
            <div className="form-card">
              <h6 className="fw-semibold mb-3">{t('registrar.uploadResults')}</h6>
              <div className="row g-3 mb-3">
                <div className="col-4">
                  <div className="text-center p-3 rounded" style={{ background: '#d1fae5' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#059669' }}>{result.created}</div>
                    <div className="small text-muted">{t('registrar.inserted')}</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="text-center p-3 rounded" style={{ background: '#dbeafe' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1d4ed8' }}>{result.skipped}</div>
                    <div className="small text-muted">{t('registrar.updated')}</div>
                  </div>
                </div>
              </div>
              {result.errors?.length > 0 && (
                <div>
                  <div className="text-muted small fw-semibold mb-2">
                    <i className="bi bi-exclamation-triangle text-warning me-1"></i>
                    {t('registrar.errors')} ({result.errors.length}):
                  </div>
                  <div style={{ maxHeight: 200, overflowY: 'auto', background: '#fff8f8', border: '1px solid #fecaca', borderRadius: 8, padding: '0.5rem 0.75rem' }}>
                    {result.errors.map((e, i) => (
                      <div key={i} className="small text-danger py-1 border-bottom" style={{ borderColor: '#fecaca !important' }}>
                        <i className="bi bi-x-circle me-1"></i>{e}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
