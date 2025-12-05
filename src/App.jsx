import React, { useState, useEffect, useRef } from 'react';
import { 
  S3Client, 
  ListObjectsV2Command, 
  PutObjectCommand, 
  GetObjectCommand, 
  DeleteObjectCommand 
} from '@aws-sdk/client-s3';
import { Cloud, Folder, File, Upload, ArrowLeft, Download, Trash2, ChevronRight, AlertCircle, CheckCircle, LogOut } from 'lucide-react';

const App = () => {
  const [credentials, setCredentials] = useState(null);
  const [s3Client, setS3Client] = useState(null);

  const handleConnect = (creds) => {
    const client = new S3Client({
      region: creds.region,
      credentials: {
        accessKeyId: creds.accessKeyId,
        secretAccessKey: creds.secretAccessKey,
      },
    });
    setS3Client(client);
    setCredentials(creds);
  };

  const handleLogout = () => {
    setS3Client(null);
    setCredentials(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      {!s3Client ? (
        <LoginForm onConnect={handleConnect} />
      ) : (
        <FileManager 
          s3Client={s3Client} 
          bucketName={credentials.bucketName} 
          onLogout={handleLogout}
        />
      )}
    </div>
  );
};

const LoginForm = ({ onConnect }) => {
  const [formData, setFormData] = useState({
    bucketName: '',
    region: 'us-east-1',
    accessKeyId: '',
    secretAccessKey: ''
  });
  const [showCorsHelp, setShowCorsHelp] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.bucketName && formData.accessKeyId && formData.secretAccessKey) {
      onConnect(formData);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-xl overflow-hidden">
        <div className="bg-indigo-600 p-6 text-center">
          <div className="mx-auto bg-white/20 w-16 h-16 rounded-full flex items-center justify-center mb-4 backdrop-blur-sm">
            <Cloud className="text-white w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white">S3 File Manager</h1>
          <p className="text-indigo-100 text-sm mt-1">Secure Client-Side Connection</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Bucket Name</label>
            <input
              type="text"
              required
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              placeholder="my-awesome-bucket"
              value={formData.bucketName}
              onChange={(e) => setFormData({...formData, bucketName: e.target.value})}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Region</label>
            <input
              type="text"
              required
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              placeholder="us-east-1"
              value={formData.region}
              onChange={(e) => setFormData({...formData, region: e.target.value})}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Access Key ID</label>
            <input
              type="password"
              required
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              placeholder="AKIA..."
              value={formData.accessKeyId}
              onChange={(e) => setFormData({...formData, accessKeyId: e.target.value})}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Secret Access Key</label>
            <input
              type="password"
              required
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              placeholder="wJalr..."
              value={formData.secretAccessKey}
              onChange={(e) => setFormData({...formData, secretAccessKey: e.target.value})}
            />
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-lg transition-colors shadow-lg shadow-indigo-200"
          >
            Connect to Bucket
          </button>
        </form>

        <div className="bg-slate-50 p-4 border-t border-slate-100 text-xs text-slate-500">
            <button 
                onClick={() => setShowCorsHelp(!showCorsHelp)}
                className="flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium mb-2"
            >
                <AlertCircle size={14} /> Connection failing? Check CORS settings.
            </button>
            
            {showCorsHelp && (
                <div className="bg-amber-50 border border-amber-200 rounded p-3 text-amber-800">
                    <p className="mb-2">Go to AWS Console &gt; S3 &gt; Permissions &gt; CORS and paste:</p>
                    <pre className="bg-white p-2 rounded border border-amber-100 overflow-x-auto text-[10px] font-mono">
{`[
    {
        "AllowedHeaders": ["*"],
        "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
        "AllowedOrigins": ["*"],
        "ExposeHeaders": []
    }
]`}
                    </pre>
                </div>
            )}
            <p className="mt-2 text-center text-slate-400">Keys are never sent to our servers. They stay in your browser.</p>
        </div>
      </div>
    </div>
  );
};

const FileManager = ({ s3Client, bucketName, onLogout }) => {
  const [currentPrefix, setCurrentPrefix] = useState(''); // Empty string = root
  const [files, setFiles] = useState([]);
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  
  const fileInputRef = useRef(null);

  const fetchFiles = async (prefix) => {
    setLoading(true);
    setError(null);
    try {
      const command = new ListObjectsV2Command({
        Bucket: bucketName,
        Prefix: prefix,
        Delimiter: '/',
      });
      
      const response = await s3Client.send(command);
      
      // Process folders (CommonPrefixes)
      const newFolders = response.CommonPrefixes 
        ? response.CommonPrefixes.map(p => ({
            name: p.Prefix.slice(prefix.length, -1), // Remove current prefix and trailing slash
            prefix: p.Prefix
          }))
        : [];
      
      // Process files (Contents)
      const newFiles = response.Contents 
        ? response.Contents
            .filter(f => f.Key !== prefix) // Filter out the folder placeholder itself
            .map(f => ({
                name: f.Key.slice(prefix.length),
                key: f.Key,
                size: f.Size,
                lastModified: f.LastModified
            }))
        : [];

      setFolders(newFolders);
      setFiles(newFiles);
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to list objects. Check your CORS settings and permissions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles(currentPrefix);
  }, [currentPrefix]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: currentPrefix + file.name,
        Body: file,
      });
      await s3Client.send(command);
      fetchFiles(currentPrefix); // Refresh
    } catch (err) {
      alert(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownload = async (fileKey, fileName) => {
    try {
      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: fileKey
      });
      const response = await s3Client.send(command);
      
      // Convert stream to blob
      const blob = await new Response(response.Body).blob();
      const url = window.URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      alert(`Download failed: ${err.message}`);
    }
  };

  const handleDelete = async (fileKey) => {
    if (!confirm('Are you sure you want to delete this file?')) return;
    try {
      const command = new DeleteObjectCommand({
        Bucket: bucketName,
        Key: fileKey
      });
      await s3Client.send(command);
      fetchFiles(currentPrefix);
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const navigateUp = () => {
    if (currentPrefix === '') return;
    const parts = currentPrefix.split('/').filter(Boolean);
    parts.pop();
    const newPrefix = parts.length > 0 ? parts.join('/') + '/' : '';
    setCurrentPrefix(newPrefix);
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center gap-3">
            <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
                <Cloud size={24} />
            </div>
            <div>
                <h2 className="font-bold text-slate-800 text-lg">{bucketName}</h2>
                <p className="text-xs text-slate-500 font-mono">s3://{bucketName}/{currentPrefix}</p>
            </div>
        </div>
        <button 
            onClick={onLogout}
            className="flex items-center gap-2 text-slate-500 hover:text-red-600 px-3 py-2 rounded-lg hover:bg-red-50 transition-colors text-sm font-medium"
        >
            <LogOut size={16} /> Disconnect
        </button>
      </header>

      {/* Toolbar / Breadcrumbs */}
      <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex items-center gap-2 overflow-hidden">
            <button 
                onClick={navigateUp}
                disabled={currentPrefix === ''}
                className="p-1.5 rounded hover:bg-slate-200 disabled:opacity-30 text-slate-600 transition-colors"
                title="Go Up"
            >
                <ArrowLeft size={20} />
            </button>
            <div className="flex items-center text-sm text-slate-600 font-medium">
                <button 
                    onClick={() => setCurrentPrefix('')}
                    className={`hover:bg-indigo-100 hover:text-indigo-700 px-2 py-1 rounded transition-colors ${currentPrefix === '' ? 'text-indigo-700 font-bold bg-indigo-50' : ''}`}
                >
                    Root
                </button>
                {currentPrefix.split('/').filter(Boolean).map((part, index, arr) => {
                    const path = arr.slice(0, index + 1).join('/') + '/';
                    return (
                        <React.Fragment key={path}>
                            <ChevronRight size={14} className="text-slate-400 mx-1" />
                            <button 
                                onClick={() => setCurrentPrefix(path)}
                                className="hover:bg-indigo-100 hover:text-indigo-700 px-2 py-1 rounded transition-colors"
                            >
                                {part}
                            </button>
                        </React.Fragment>
                    );
                })}
            </div>
        </div>
        
        <div className="flex items-center gap-3">
            <input 
                type="file" 
                ref={fileInputRef}
                className="hidden" 
                onChange={handleUpload}
            />
            <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg shadow-sm transition-all active:scale-95 disabled:opacity-70 disabled:active:scale-100"
            >
                {uploading ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" /> 
                ) : (
                    <Upload size={18} />
                )}
                <span>Upload File</span>
            </button>
        </div>
      </div>

      {/* Content Area */}
      <main className="flex-1 overflow-auto bg-slate-50 p-6">
        {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-start gap-3">
                <AlertCircle className="shrink-0 mt-0.5" size={18} />
                <div>
                    <h3 className="font-semibold">Connection Error</h3>
                    <p className="text-sm mt-1">{error}</p>
                    <p className="text-xs mt-2 text-red-500">Ensure CORS is configured correctly on your bucket to allow this origin.</p>
                </div>
            </div>
        )}

        {loading && !files.length && !folders.length ? (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                
                {/* Folders */}
                {folders.map((folder) => (
                    <div 
                        key={folder.prefix}
                        onClick={() => setCurrentPrefix(folder.prefix)}
                        className="group bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-300 hover:ring-2 hover:ring-indigo-100 cursor-pointer transition-all flex items-center gap-3"
                    >
                        <div className="bg-yellow-50 text-yellow-500 p-2.5 rounded-lg group-hover:bg-yellow-100 transition-colors">
                            <Folder size={24} fill="currentColor" fillOpacity={0.2} />
                        </div>
                        <div className="overflow-hidden">
                            <h3 className="font-medium text-slate-700 truncate group-hover:text-indigo-700 transition-colors" title={folder.name}>
                                {folder.name}
                            </h3>
                            <p className="text-xs text-slate-400">Folder</p>
                        </div>
                    </div>
                ))}

                {/* Files */}
                {files.map((file) => (
                    <div 
                        key={file.key}
                        className="group bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                    >
                        <div className="flex items-start gap-3 mb-3">
                            <div className="bg-indigo-50 text-indigo-500 p-2.5 rounded-lg">
                                <File size={24} />
                            </div>
                            <div className="overflow-hidden w-full">
                                <h3 className="font-medium text-slate-700 truncate" title={file.name}>
                                    {file.name}
                                </h3>
                                <div className="flex justify-between items-center mt-1">
                                    <p className="text-xs text-slate-400">{formatSize(file.size)}</p>
                                    <p className="text-[10px] text-slate-300">
                                        {file.lastModified?.toLocaleDateString()}
                                    </p>
                                </div>
                            </div>
                        </div>
                        
                        <div className="flex gap-2 pt-3 border-t border-slate-100 opacity-60 group-hover:opacity-100 transition-opacity">
                            <button 
                                onClick={() => handleDownload(file.key, file.name)}
                                className="flex-1 flex items-center justify-center gap-1 text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 py-1.5 rounded border border-slate-200 transition-colors"
                            >
                                <Download size={14} /> Download
                            </button>
                            <button 
                                onClick={() => handleDelete(file.key)}
                                className="px-2.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                title="Delete"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </div>
                ))}

                {!loading && files.length === 0 && folders.length === 0 && (
                    <div className="col-span-full py-16 text-center text-slate-400">
                        <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Folder size={32} className="opacity-50" />
                        </div>
                        <p>This folder is empty</p>
                    </div>
                )}
            </div>
        )}
      </main>
    </div>
  );
};

export default App;