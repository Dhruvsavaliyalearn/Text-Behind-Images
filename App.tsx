import React, { useState, useRef, useCallback } from 'react';
import { Upload, Type, Download, Sparkles, Image as ImageIcon, RefreshCcw, Trash2, Wand2, Layers, ScanFace } from 'lucide-react';
import { FontStyle, TextPosition, ImageState, FontPrompts, PositionPrompts } from './types';
import { generateTextBehindImage, analyzeImage, suggestCaption } from './services/geminiService';
import { Spinner } from './components/Spinner';

const App: React.FC = () => {
  const [imageState, setImageState] = useState<ImageState>({ original: null, generated: null, mimeType: '' });
  const [text, setText] = useState('');
  const [subject, setSubject] = useState('');
  const [fontStyle, setFontStyle] = useState<FontStyle>(FontStyle.MODERN_SANS);
  const [position, setPosition] = useState<TextPosition>(TextPosition.UPPER_THIRD);
  const [color, setColor] = useState('#ffffff');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const PRESET_COLORS = [
    '#FFFFFF', '#000000', '#FF3B30', '#FF9500', '#FFCC00', 
    '#34C759', '#5AC8FA', '#007AFF', '#AF52DE', '#FF2D55'
  ];

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data:image/xyz;base64, prefix for the API calls
      const base64Data = base64String.split(',')[1];
      
      setImageState({
        original: base64Data,
        generated: null,
        mimeType: file.type
      });
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  }, []);

  const handleGenerate = async () => {
    if (!imageState.original) return;
    if (!text) {
        setError("Please enter some text.");
        return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const generatedData = await generateTextBehindImage(
        imageState.original,
        imageState.mimeType,
        { text, fontStyle, position, color, subject }
      );
      setImageState(prev => ({ ...prev, generated: generatedData }));
    } catch (err: any) {
      setError(err.message || "Failed to generate image. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSmartAnalyze = async () => {
    if (!imageState.original) return;
    
    setIsAnalyzing(true);
    try {
      const result = await analyzeImage(imageState.original, imageState.mimeType);
      setText(result.caption);
      setSubject(result.subject);
      setFontStyle(result.fontStyle);
      setColor(result.color);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAutoCaption = async () => {
    if (!imageState.original) return;
    
    // Reuse the analysis but just for caption to keep it simple if user specifically clicked the text wand
    // Or we can use the older suggestCaption
    try {
        const suggestion = await suggestCaption(imageState.original, imageState.mimeType);
        setText(suggestion);
    } catch (err) {
        console.error(err);
    }
  };

  const handleDownload = () => {
    if (!imageState.generated) return;
    const link = document.createElement('a');
    link.href = `data:${imageState.mimeType};base64,${imageState.generated}`;
    link.download = `layerai-edited-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetApp = () => {
    setImageState({ original: null, generated: null, mimeType: '' });
    setText('');
    setSubject('');
    setError(null);
  };

  // UI Components for Clean Layout
  
  const renderFontCard = (style: FontStyle, label: string, previewFontClass: string) => (
    <button
      key={style}
      onClick={() => setFontStyle(style)}
      className={`p-3 rounded-xl border text-left transition-all duration-200 flex flex-col gap-1
        ${fontStyle === style 
          ? 'bg-indigo-600 border-indigo-400 ring-2 ring-indigo-400/30 shadow-lg shadow-indigo-900/20' 
          : 'bg-gray-800 border-gray-700 hover:border-gray-600 hover:bg-gray-750'
        }`}
    >
      <span className={`text-lg leading-none ${previewFontClass} ${fontStyle === style ? 'text-white' : 'text-gray-300'}`}>Abc</span>
      <span className="text-xs text-gray-400 font-medium">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-950 text-white font-sans selection:bg-indigo-500/30">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-950/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <span className="font-bold text-lg">L</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-gray-100">Layer<span className="text-indigo-400">AI</span></h1>
          </div>
          <div className="flex items-center gap-4">
            <a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">Docs</a>
            <div className="h-4 w-px bg-gray-800"></div>
            <span className="text-xs font-mono text-gray-500">Gemini 2.5 Flash Image</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm flex items-center gap-2 animate-fade-in">
            <span className="font-bold">Error:</span> {error}
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-8">
          
          {/* Left Column: Controls */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Upload Section (Collapsed if image exists, Expanded if not) */}
            {!imageState.original ? (
              <div 
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-12 flex flex-col items-center justify-center cursor-pointer transition-all duration-300 group h-64
                  ${isDragging 
                    ? 'border-indigo-400 bg-indigo-500/10 scale-[1.02] ring-2 ring-indigo-500/20' 
                    : 'border-gray-700 hover:border-indigo-500 hover:bg-indigo-500/5'
                  }`}
              >
                <div className={`w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mb-4 transition-transform duration-300 ${!isDragging && 'group-hover:scale-110'}`}>
                  <Upload className={`w-8 h-8 text-gray-400 ${isDragging || 'group-hover:text-indigo-400'}`} />
                </div>
                <h3 className="text-lg font-semibold text-gray-200">
                  {isDragging ? 'Drop Image Here' : 'Upload Source Image'}
                </h3>
                <p className="text-sm text-gray-500 mt-2 text-center max-w-xs">
                  {isDragging ? 'Release to upload' : 'Drag & drop or click to select'}
                </p>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                  className="hidden" 
                  accept="image/*"
                />
              </div>
            ) : (
              // Controls Panel
              <div className="space-y-8 animate-fade-in">
                
                {/* Image Preview Thumbnail & Reset */}
                <div className="flex items-center justify-between bg-gray-900 p-3 rounded-xl border border-gray-800">
                  <div className="flex items-center gap-3">
                    <img 
                      src={`data:${imageState.mimeType};base64,${imageState.original}`} 
                      alt="Source" 
                      className="w-12 h-12 object-cover rounded-lg border border-gray-700" 
                    />
                    <div>
                        <p className="text-sm font-medium text-gray-200">Source Image</p>
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="text-xs text-indigo-400 hover:underline"
                        >
                            Change
                        </button>
                    </div>
                  </div>
                  <button 
                    onClick={resetApp}
                    className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-red-400 transition-colors"
                    title="Reset All"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileUpload} 
                    className="hidden" 
                    accept="image/*"
                  />
                </div>

                {/* NEW: Smart Configure Button */}
                <button
                  onClick={handleSmartAnalyze}
                  disabled={isAnalyzing}
                  className="w-full py-3 px-4 bg-gradient-to-r from-emerald-900/50 to-teal-900/50 border border-emerald-700/50 hover:border-emerald-500 hover:from-emerald-800/50 hover:to-teal-800/50 text-emerald-100 rounded-xl flex items-center justify-center gap-2 transition-all group"
                >
                  {isAnalyzing ? <Spinner className="w-4 h-4 text-emerald-400" /> : <Sparkles className="w-4 h-4 text-emerald-400 group-hover:text-emerald-300" />}
                  <span className="text-sm font-semibold">Smart Auto-Configure Settings</span>
                </button>

                {/* Subject Input (Updated with Auto Detect) */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-400" />
                      Subject to Layer Behind
                    </label>
                    <button 
                      onClick={handleSmartAnalyze}
                      disabled={isAnalyzing}
                      className="text-xs flex items-center gap-1 text-indigo-400 hover:text-indigo-300 transition-colors disabled:opacity-50"
                      title="Auto-detect subject"
                    >
                      {isAnalyzing ? <Spinner className="w-3 h-3" /> : <ScanFace className="w-3 h-3" />}
                      Detect
                    </button>
                  </div>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Model, Car, Cat (Leave empty for auto)"
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none"
                  />
                </div>

                {/* Text Input */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
                      <Type className="w-4 h-4 text-indigo-400" />
                      Text Content
                    </label>
                    <button 
                      onClick={handleAutoCaption}
                      disabled={isAnalyzing} // Disable if main analysis is running
                      className="text-xs flex items-center gap-1 text-indigo-400 hover:text-indigo-300 transition-colors disabled:opacity-50"
                    >
                      <Wand2 className="w-3 h-3" />
                      Suggest Caption
                    </button>
                  </div>
                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="e.g. SUMMER, VIBES, FUTURE"
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none font-bold tracking-wider"
                  />
                </div>

                {/* Typography Styles */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-gray-300">Typography Style</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {renderFontCard(FontStyle.MODERN_SANS, 'Modern Sans', 'font-sans font-black')}
                    {renderFontCard(FontStyle.CLASSIC_SERIF, 'Luxury Serif', 'font-serif font-bold italic')}
                    {renderFontCard(FontStyle.HANDWRITTEN, 'Script', 'font-mono italic')}
                    {renderFontCard(FontStyle.NEON, 'Neon', 'font-sans font-light drop-shadow-lg')}
                    {renderFontCard(FontStyle.GRAFFITI, 'Urban', 'font-mono font-black')}
                    {renderFontCard(FontStyle.CINEMATIC, 'Cinematic', 'font-sans tracking-[0.2em] uppercase')}
                    
                    {renderFontCard(FontStyle.RETRO_70S, 'Retro 70s', 'font-serif font-black italic')}
                    {renderFontCard(FontStyle.GOTHIC, 'Gothic', 'font-serif font-bold')}
                    {renderFontCard(FontStyle.MINIMALIST, 'Minimal', 'font-sans font-thin')}
                    {renderFontCard(FontStyle.COMIC, 'Comic', 'font-sans font-extrabold')}
                    {renderFontCard(FontStyle.GLITCH, 'Glitch', 'font-mono tracking-widest')}
                    {renderFontCard(FontStyle.BOLD_SLAB, 'Slab', 'font-serif font-black uppercase')}
                  </div>
                </div>

                {/* Position & Color */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-gray-300">Position</label>
                    <select 
                      value={position}
                      onChange={(e) => setPosition(e.target.value as TextPosition)}
                      className="w-full bg-gray-900 border border-gray-700 rounded-xl px-3 py-2.5 text-sm text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    >
                      <option value={TextPosition.UPPER_THIRD}>Header (Top)</option>
                      <option value={TextPosition.CENTER}>Center</option>
                      <option value={TextPosition.LOWER_THIRD}>Footer (Bottom)</option>
                      <option value={TextPosition.HUGE_BACKGROUND}>Fill Background</option>
                    </select>
                  </div>
                  
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-gray-300">Color</label>
                    <div className="flex items-center gap-2 bg-gray-900 border border-gray-700 rounded-xl px-3 py-2">
                        <input 
                            type="color" 
                            value={color}
                            onChange={(e) => setColor(e.target.value)}
                            className="w-6 h-6 rounded-full overflow-hidden border-0 p-0 bg-transparent cursor-pointer shrink-0"
                        />
                        <span className="text-xs text-gray-400 font-mono uppercase flex-1">{color}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {PRESET_COLORS.map((preset) => (
                            <button
                                key={preset}
                                onClick={() => setColor(preset)}
                                className={`w-5 h-5 rounded-full border border-gray-600 transition-transform hover:scale-110 focus:outline-none ${color.toLowerCase() === preset.toLowerCase() ? 'ring-2 ring-white ring-offset-1 ring-offset-gray-900' : ''}`}
                                style={{ backgroundColor: preset }}
                                title={preset}
                            />
                        ))}
                    </div>
                  </div>
                </div>

                {/* Generate Button */}
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating || !text}
                  className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-900/40 transition-all transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 flex items-center justify-center gap-2"
                >
                  {isGenerating ? (
                    <>
                      <Spinner />
                      <span>Processing with Gemini...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      <span>Generate Composite</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Workspace / Result */}
          <div className="lg:col-span-8 bg-gray-900 rounded-3xl border border-gray-800 overflow-hidden relative min-h-[600px] flex flex-col">
            
            {/* Toolbar */}
            <div className="h-14 border-b border-gray-800 bg-gray-900 flex items-center justify-between px-6">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Canvas Preview</span>
                <div className="flex items-center gap-2">
                    {/* Added Reset Canvas Button */}
                    {(imageState.original || imageState.generated) && (
                        <button 
                            onClick={resetApp}
                            className="flex items-center gap-2 px-3 py-1.5 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors text-xs font-medium"
                            title="Clear Canvas & Start Over"
                        >
                            <Trash2 className="w-3 h-3" />
                            <span>Reset Canvas</span>
                        </button>
                    )}
                    
                    {imageState.generated && (
                        <>
                            <div className="w-px h-4 bg-gray-800 mx-1"></div>
                            <button 
                                onClick={handleGenerate} 
                                className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
                                title="Regenerate"
                            >
                                <RefreshCcw className="w-4 h-4" />
                            </button>
                            <button 
                                onClick={handleDownload}
                                className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-white text-xs font-medium rounded-lg transition-colors"
                            >
                                <Download className="w-3 h-3" />
                                Save Image
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Canvas Area */}
            <div className="flex-1 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] bg-gray-950 relative flex items-center justify-center p-8">
                
                {!imageState.original && (
                    <div className="text-center opacity-20 select-none">
                        <ImageIcon className="w-24 h-24 mx-auto mb-4" />
                        <p className="text-2xl font-bold">No Image Loaded</p>
                    </div>
                )}

                {imageState.original && !imageState.generated && (
                    <div className="relative max-w-full max-h-full shadow-2xl shadow-black/50 rounded-lg overflow-hidden group">
                         <img 
                            src={`data:${imageState.mimeType};base64,${imageState.original}`} 
                            alt="Original" 
                            className={`max-h-[600px] w-auto object-contain ${isGenerating ? 'opacity-50 blur-sm scale-95' : 'opacity-100'} transition-all duration-700`} 
                        />
                        {isGenerating && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
                                <Spinner className="w-12 h-12 text-white mb-4" />
                                <p className="text-white font-medium text-lg animate-pulse">Analyzing Depth & Segmenting...</p>
                            </div>
                        )}
                    </div>
                )}

                {imageState.generated && (
                    <div className="relative max-w-full max-h-full shadow-2xl shadow-black/50 rounded-lg overflow-hidden animate-fade-in">
                         <img 
                            src={`data:${imageState.mimeType};base64,${imageState.generated}`} 
                            alt="Generated" 
                            className="max-h-[600px] w-auto object-contain" 
                        />
                    </div>
                )}
            </div>
            
            {/* Legend/Helper */}
            {imageState.generated && (
                <div className="bg-gray-900/90 border-t border-gray-800 p-4 text-center text-xs text-gray-500 backdrop-blur-sm absolute bottom-0 w-full">
                    AI-generated images may vary. If the text placement isn't perfect, try a different position or simplify the text.
                </div>
            )}

          </div>
        </div>
      </main>
      
      {/* Global Styles for Animations */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default App;