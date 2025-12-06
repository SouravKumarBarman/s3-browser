import * as React from 'react';
import { 
  S3Client, 
  ListObjectsV2Command, 
  PutObjectCommand, 
  GetObjectCommand, 
  DeleteObjectCommand 
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Cloud, Folder, File, Upload, ArrowLeft, Download, Trash2, ChevronRight, AlertCircle, LogOut, Info, Copy, Check, FolderPlus, X, Share2, Link, Clock, Eye, Image } from 'lucide-react';

// Destructure hooks from the React namespace to ensure availability
const { useState, useEffect, useRef } = React;

const STORAGE_KEY = 's3-browser-credentials';

const App = () => {
  const [credentials, setCredentials] = useState(null);
  const [s3Client, setS3Client] = useState(null);

  // Load credentials from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const creds = JSON.parse(stored);
        if (creds.bucketName && creds.accessKeyId && creds.secretAccessKey && creds.region) {
          const client = new S3Client({
            region: creds.region,
            credentials: {
              accessKeyId: creds.accessKeyId,
              secretAccessKey: creds.secretAccessKey,
            },
          });
          setS3Client(client);
          setCredentials(creds);
        }
      }
    } catch (err) {
      console.error('Failed to load stored credentials:', err);
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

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
    // Save credentials to localStorage
    localStorage.setItem(STORAGE_KEY, JSON.stringify(creds));
  };

  const handleLogout = () => {
    setS3Client(null);
    setCredentials(null);
    // Clear credentials from localStorage
    localStorage.removeItem(STORAGE_KEY);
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
    region: 'ap-south-1',
    accessKeyId: '',
    secretAccessKey: ''
  });
  const [copied, setCopied] = useState(false);

  const corsConfig = `[
    {
        "AllowedHeaders": ["*"],
        "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
        "AllowedOrigins": ["*"],
        "ExposeHeaders": []
    }
]`;

  const handleCopy = () => {
    navigator.clipboard.writeText(corsConfig);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.bucketName && formData.accessKeyId && formData.secretAccessKey) {
      onConnect(formData);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 flex items-center justify-center bg-slate-100">
      <div className="w-full max-w-5xl bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col md:flex-row">
        
        {/* Left Side: Instructions */}
        <div className="w-full md:w-1/2 bg-indigo-600 p-8 text-white flex flex-col justify-center">
          <div className="mb-6">
            <div className="bg-white/20 w-12 h-12 rounded-xl flex items-center justify-center mb-4 backdrop-blur-sm">
              <Info className="text-white w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Before You Connect</h2>
            <p className="text-indigo-100 text-sm leading-relaxed">
              This tool runs entirely in your browser. For it to access your S3 bucket, you <strong>must</strong> configure Cross-Origin Resource Sharing (CORS) in AWS.
            </p>
          </div>

          <div className="bg-indigo-700/50 rounded-xl p-6 border border-indigo-500/30">
            <h3 className="font-semibold text-sm mb-3 uppercase tracking-wider text-indigo-200">Configuration Steps</h3>
            <ol className="list-decimal pl-4 space-y-3 text-sm text-indigo-50">
              <li>Log in to your <strong>AWS Console</strong>.</li>
              <li>Navigate to <strong>S3</strong> and open your bucket.</li>
              <li>Go to the <strong>Permissions</strong> tab.</li>
              <li>Scroll down to <strong>Cross-origin resource sharing (CORS)</strong>.</li>
              <li>Click <strong>Edit</strong> and paste this JSON:</li>
            </ol>

            <div className="relative mt-4 group">
              <pre className="bg-indigo-900/80 p-3 rounded-lg text-xs font-mono text-indigo-100 overflow-x-auto border border-indigo-500/50">
                {corsConfig}
              </pre>
              <button 
                onClick={handleCopy}
                className="absolute top-2 right-2 p-1.5 bg-white/10 hover:bg-white/20 rounded text-white transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                title="Copy to clipboard"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="w-full md:w-1/2 p-8 md:p-12 bg-white flex flex-col justify-center">
          <div className="text-center md:text-left mb-8">
            <div className="inline-block md:hidden bg-indigo-100 p-3 rounded-full mb-4 text-indigo-600">
              <Cloud size={24} />
            </div>
            <h1 className="text-2xl font-bold text-slate-800">S3 File Manager</h1>
            <p className="text-slate-500 text-sm mt-1">Enter your bucket credentials to start.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Bucket Name</label>
              <input
                type="text"
                required
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-medium text-slate-800"
                placeholder="e.g., my-project-assets"
                value={formData.bucketName}
                onChange={(e) => setFormData({...formData, bucketName: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Region</label>
              <input
                type="text"
                required
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-medium text-slate-800"
                placeholder="e.g., us-east-1"
                value={formData.region}
                onChange={(e) => setFormData({...formData, region: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Access Key ID</label>
              <input
                type="password"
                required
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-mono text-sm"
                placeholder="AKIA..."
                value={formData.accessKeyId}
                onChange={(e) => setFormData({...formData, accessKeyId: e.target.value})}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Secret Access Key</label>
              <input
                type="password"
                required
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-mono text-sm"
                placeholder="wJalr..."
                value={formData.secretAccessKey}
                onChange={(e) => setFormData({...formData, secretAccessKey: e.target.value})}
              />
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-indigo-200 hover:shadow-indigo-300 active:scale-[0.98] mt-4 flex items-center justify-center gap-2"
            >
              <Cloud size={20} /> Connect Securely
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            Security Note: Your keys are processed locally in your browser and are never sent to our servers.
          </p>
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
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareFile, setShareFile] = useState(null);
  const [shareDuration, setShareDuration] = useState(3600); // Default 1 hour in seconds
  const [shareUrl, setShareUrl] = useState('');
  const [generatingUrl, setGeneratingUrl] = useState(false);
  const [urlCopied, setUrlCopied] = useState(false);
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  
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
      // Convert File to ArrayBuffer for browser compatibility with AWS SDK v3
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      
      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: currentPrefix + file.name,
        Body: uint8Array,
        ContentType: file.type || 'application/octet-stream',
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

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    
    // Sanitize folder name - remove leading/trailing slashes and spaces
    const sanitizedName = newFolderName.trim().replace(/^\/+|\/+$/g, '');
    if (!sanitizedName) return;

    setCreatingFolder(true);
    try {
      // In S3, folders are created by putting an empty object with a trailing slash
      const folderKey = currentPrefix + sanitizedName + '/';
      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: folderKey,
        Body: new Uint8Array(0), // Empty content
      });
      await s3Client.send(command);
      setShowCreateFolder(false);
      setNewFolderName('');
      fetchFiles(currentPrefix); // Refresh
    } catch (err) {
      alert(`Failed to create folder: ${err.message}`);
    } finally {
      setCreatingFolder(false);
    }
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleShare = async (file) => {
    setShareFile(file);
    setShowShareModal(true);
    setShareUrl('');
    setUrlCopied(false);
  };

  const generatePresignedUrl = async () => {
    if (!shareFile) return;
    
    setGeneratingUrl(true);
    try {
      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: shareFile.key,
      });
      
      const url = await getSignedUrl(s3Client, command, {
        expiresIn: shareDuration,
      });
      
      setShareUrl(url);
    } catch (err) {
      alert(`Failed to generate share link: ${err.message}`);
    } finally {
      setGeneratingUrl(false);
    }
  };

  const copyShareUrl = () => {
    navigator.clipboard.writeText(shareUrl);
    setUrlCopied(true);
    setTimeout(() => setUrlCopied(false), 2000);
  };

  const closeShareModal = () => {
    setShowShareModal(false);
    setShareFile(null);
    setShareUrl('');
    setShareDuration(3600);
    setUrlCopied(false);
  };

  const formatDuration = (seconds) => {
    if (seconds < 3600) return `${seconds / 60} minutes`;
    if (seconds < 86400) return `${seconds / 3600} hour${seconds >= 7200 ? 's' : ''}`;
    return `${seconds / 86400} day${seconds >= 172800 ? 's' : ''}`;
  };

  const isImageFile = (fileName) => {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg', '.ico'];
    const lowerName = fileName.toLowerCase();
    return imageExtensions.some(ext => lowerName.endsWith(ext));
  };

  const handleImagePreview = async (file) => {
    setPreviewImage(file);
    setShowImagePreview(true);
    setLoadingPreview(true);
    setPreviewUrl('');
    
    try {
      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: file.key,
      });
      
      // Generate a short-lived presigned URL for preview
      const url = await getSignedUrl(s3Client, command, {
        expiresIn: 3600, // 1 hour for viewing
      });
      
      setPreviewUrl(url);
    } catch (err) {
      alert(`Failed to load image: ${err.message}`);
      setShowImagePreview(false);
    } finally {
      setLoadingPreview(false);
    }
  };

  const closeImagePreview = () => {
    setShowImagePreview(false);
    setPreviewImage(null);
    setPreviewUrl('');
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
            <button 
                onClick={() => setShowCreateFolder(true)}
                className="flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg border border-slate-300 shadow-sm transition-all active:scale-95"
            >
                <FolderPlus size={18} />
                <span>New Folder</span>
            </button>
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
                            <div className={`p-2.5 rounded-lg ${isImageFile(file.name) ? 'bg-purple-50 text-purple-500' : 'bg-indigo-50 text-indigo-500'}`}>
                                {isImageFile(file.name) ? <Image size={24} /> : <File size={24} />}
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
                            {isImageFile(file.name) && (
                                <button 
                                    onClick={() => handleImagePreview(file)}
                                    className="flex-1 flex items-center justify-center gap-1 text-xs font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 py-1.5 rounded border border-purple-200 transition-colors"
                                >
                                    <Eye size={14} /> View
                                </button>
                            )}
                            <button 
                                onClick={() => handleDownload(file.key, file.name)}
                                className="flex-1 flex items-center justify-center gap-1 text-xs font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 py-1.5 rounded border border-slate-200 transition-colors"
                            >
                                <Download size={14} /> Download
                            </button>
                            <button 
                                onClick={() => handleShare(file)}
                                className="px-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                                title="Share"
                            >
                                <Share2 size={16} />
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

      {/* Create Folder Modal */}
      {showCreateFolder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <FolderPlus size={20} className="text-indigo-600" />
                Create New Folder
              </h3>
              <button 
                onClick={() => {
                  setShowCreateFolder(false);
                  setNewFolderName('');
                }}
                className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6">
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Folder Name
              </label>
              <input
                type="text"
                autoFocus
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-medium text-slate-800"
                placeholder="e.g., my-folder"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newFolderName.trim()) {
                    handleCreateFolder();
                  }
                }}
              />
              <p className="text-xs text-slate-400 mt-2">
                The folder will be created at: <span className="font-mono text-slate-500">s3://{bucketName}/{currentPrefix}{newFolderName || '...'}/</span>
              </p>
            </div>

            <div className="flex gap-3 px-6 py-4 bg-slate-50 border-t border-slate-200">
              <button
                onClick={() => {
                  setShowCreateFolder(false);
                  setNewFolderName('');
                }}
                className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateFolder}
                disabled={!newFolderName.trim() || creatingFolder}
                className="flex-1 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {creatingFolder ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                    Creating...
                  </>
                ) : (
                  <>
                    <FolderPlus size={18} />
                    Create Folder
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share File Modal */}
      {showShareModal && shareFile && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Share2 size={20} className="text-indigo-600" />
                Share File
              </h3>
              <button 
                onClick={closeShareModal}
                className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6">
              {/* File info */}
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg mb-5">
                <div className="bg-indigo-100 text-indigo-600 p-2 rounded-lg">
                  <File size={20} />
                </div>
                <div className="overflow-hidden">
                  <p className="font-medium text-slate-700 truncate" title={shareFile.name}>{shareFile.name}</p>
                  <p className="text-xs text-slate-400">{formatSize(shareFile.size)}</p>
                </div>
              </div>

              {/* Duration selector */}
              <label className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                <Clock size={16} className="text-slate-400" />
                Link Expiration
              </label>
              <select
                value={shareDuration}
                onChange={(e) => {
                  setShareDuration(Number(e.target.value));
                  setShareUrl(''); // Reset URL when duration changes
                  setUrlCopied(false);
                }}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-medium text-slate-800 mb-4"
              >
                <option value={300}>5 minutes</option>
                <option value={900}>15 minutes</option>
                <option value={1800}>30 minutes</option>
                <option value={3600}>1 hour</option>
                <option value={7200}>2 hours</option>
                <option value={21600}>6 hours</option>
                <option value={43200}>12 hours</option>
                <option value={86400}>1 day</option>
                <option value={259200}>3 days</option>
                <option value={604800}>7 days</option>
              </select>

              {/* Generate button or URL display */}
              {!shareUrl ? (
                <button
                  onClick={generatePresignedUrl}
                  disabled={generatingUrl}
                  className="w-full px-4 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {generatingUrl ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Link size={18} />
                      Generate Share Link
                    </>
                  )}
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      className="w-full px-4 py-2.5 pr-24 bg-slate-50 border border-slate-200 rounded-lg font-mono text-xs text-slate-600 truncate"
                    />
                    <button
                      onClick={copyShareUrl}
                      className={`absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1 ${
                        urlCopied 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'
                      }`}
                    >
                      {urlCopied ? (
                        <>
                          <Check size={14} />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy size={14} />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 flex items-center gap-1">
                    <Clock size={12} />
                    This link will expire in {formatDuration(shareDuration)}
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-3 px-6 py-4 bg-slate-50 border-t border-slate-200">
              <button
                onClick={closeShareModal}
                className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-100 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      {showImagePreview && previewImage && (
        <div 
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={closeImagePreview}
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="bg-purple-100 text-purple-600 p-2 rounded-lg">
                  <Image size={20} />
                </div>
                <div className="overflow-hidden">
                  <h3 className="font-bold text-slate-800 truncate" title={previewImage.name}>
                    {previewImage.name}
                  </h3>
                  <p className="text-xs text-slate-400">{formatSize(previewImage.size)}</p>
                </div>
              </div>
              <button 
                onClick={closeImagePreview}
                className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>
            
            {/* Image Container */}
            <div className="flex-1 overflow-auto bg-slate-100 flex items-center justify-center p-4 min-h-[300px]">
              {loadingPreview ? (
                <div className="flex flex-col items-center gap-3 text-slate-400">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
                  <p className="text-sm">Loading image...</p>
                </div>
              ) : previewUrl ? (
                <img 
                  src={previewUrl} 
                  alt={previewImage.name}
                  className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-lg"
                />
              ) : (
                <div className="text-slate-400 text-sm">Failed to load image</div>
              )}
            </div>

            {/* Footer */}
            <div className="flex gap-3 px-6 py-4 bg-slate-50 border-t border-slate-200 shrink-0">
              <button
                onClick={() => {
                  handleDownload(previewImage.key, previewImage.name);
                }}
                className="flex-1 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium transition-colors flex items-center justify-center gap-2"
              >
                <Download size={18} />
                Download
              </button>
              <button
                onClick={() => {
                  closeImagePreview();
                  handleShare(previewImage);
                }}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-100 transition-colors flex items-center gap-2"
              >
                <Share2 size={18} />
                Share
              </button>
              <button
                onClick={closeImagePreview}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-100 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;