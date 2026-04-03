
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  CampaignConfig, INDUSTRIES, Industry, TONES, INDUSTRY_OPTIONS, 
  GeneratedCampaign, EmailContent, SavedCampaign 
} from './types';
import { generateCampaignContent } from './services/geminiService';
import { 
  BriefcaseIcon, ZapIcon, LayoutIcon, CheckCircleIcon, ArrowRightIcon, ArrowLeftIcon,
  BuildingIcon, MailIcon, UsersIcon, TargetIcon, LoaderIcon, CopyIcon, RefreshIcon,
  PencilIcon, PlusIcon, CheckIcon, CodeIcon, EyeIcon,
  BoldIcon, ItalicIcon, UnderlineIcon, ListIcon, LinkIcon, UndoIcon, RedoIcon,
  H1Icon, H2Icon, AlignLeftIcon, AlignCenterIcon, AlignRightIcon, QuoteIcon, EraserIcon,
  MonitorIcon, SmartphoneIcon, TrashIcon, PrinterIcon, FileTextIcon, PlusCircleIcon,
  ImageIcon, UploadCloudIcon, MapPinIcon, ClipboardListIcon, CalendarIcon, ClockIcon, DollarIcon, TrendingUpIcon,
  UserPlusIcon, SearchIcon, PhoneIcon, LightbulbIcon, GlobeIcon, ShieldCheckIcon, RocketIcon, BarChartIcon,
  SaveIcon, BookmarkIcon, SettingsIcon, PaletteIcon, StrikethroughIcon
} from './components/Icons';
import { auth, db } from './firebase';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc, 
  onSnapshot, 
  collection, 
  query, 
  where, 
  deleteDoc,
  updateDoc,
  serverTimestamp,
  getDocFromServer
} from 'firebase/firestore';

// --- Firebase Error Handling ---

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- Error Boundary ---

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: any }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "Something went wrong.";
      try {
        const parsed = JSON.parse(this.state.error.message);
        if (parsed.error) errorMessage = parsed.error;
      } catch (e) {
        errorMessage = this.state.error.message || errorMessage;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="bg-white p-8 rounded-3xl shadow-elevated border border-slate-100 max-w-md w-full text-center space-y-6">
            <div className="w-16 h-16 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center mx-auto">
              <ShieldCheckIcon className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-black text-slate-900">System Error</h2>
            <p className="text-slate-500 font-medium">{errorMessage}</p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-4 rounded-2xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition-all"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// --- Login Component ---

const Login = ({ brandColor }: { brandColor: string }) => {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 animate-fade-in-scale">
      <div className="max-w-md w-full space-y-12 text-center">
        <div className="flex flex-col items-center gap-4">
          <div className="p-4 rounded-[2rem] shadow-elevated text-white" style={{ backgroundColor: brandColor }}>
            <BriefcaseIcon className="w-12 h-12" />
          </div>
          <h1 className="text-4xl font-black tracking-tighter text-slate-950">TradeStack</h1>
          <p className="text-slate-500 font-medium">Marketing automation for the modern trade.</p>
        </div>

        <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 space-y-8">
          <div className="space-y-2">
            <h2 className="text-xl font-black text-slate-900">Welcome Back</h2>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Sign in to your dashboard</p>
          </div>

          <button 
            onClick={handleLogin}
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-3 font-bold text-slate-700 disabled:opacity-50"
          >
            {loading ? (
              <LoaderIcon className="w-5 h-5 animate-spin" />
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            )}
            Continue with Google
          </button>

          <p className="text-[10px] text-slate-400 font-medium px-4">
            By signing in, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>

        <div className="flex items-center justify-center gap-8 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          <div className="flex items-center gap-2">
            <ShieldCheckIcon className="w-3 h-3" />
            Secure Auth
          </div>
          <div className="flex items-center gap-2">
            <ZapIcon className="w-3 h-3" />
            Instant Access
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Types & Constants ---

interface Feature {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
}

const FEATURES_LIST: Feature[] = [
  {
    id: 'marketing',
    title: 'Marketing',
    description: 'Lead generation tools',
    icon: MailIcon
  },
  {
    id: 'library',
    title: 'Library',
    description: 'Archive & Schedules',
    icon: BookmarkIcon
  },
  {
    id: 'admin',
    title: 'Settings',
    description: 'Brand profile',
    icon: SettingsIcon
  }
];

const BRAND_COLORS = [
  { name: 'Classic Blue', value: '#2563eb', soft: '#eff6ff' },
  { name: 'Forest Green', value: '#059669', soft: '#ecfdf5' },
  { name: 'Deep Orange', value: '#ea580c', soft: '#fff7ed' },
  { name: 'Modern Indigo', value: '#6366f1', soft: '#eef2ff' },
  { name: 'Slate Steel', value: '#334155', soft: '#f8fafc' },
  { name: 'Vibrant Teal', value: '#0d9488', soft: '#f0fdfa' },
];

// --- Shared Components ---

const ToolbarButton = ({ onClick, icon: Icon, label, isActive }: any) => (
  <button
    onMouseDown={(e) => { e.preventDefault(); onClick(); }}
    className={`p-1.5 rounded-md transition-all duration-200 ${
      isActive 
        ? 'bg-slate-100 shadow-inner text-slate-900' 
        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
    }`}
    title={label}
  >
    <Icon className="w-3.5 h-3.5" />
  </button>
);

const RichTextToolbar = ({ onCommand, activeFormats }: { onCommand: (cmd: string, val?: string) => void, activeFormats: string[] }) => {
  return (
    <div className="flex flex-wrap items-center gap-1 p-2 bg-white/80 border-b border-slate-100 sticky top-0 z-20 backdrop-blur-md">
      <div className="flex items-center gap-1 px-1">
        <ToolbarButton onClick={() => onCommand('formatBlock', 'H1')} icon={H1Icon} label="Heading 1" isActive={false} />
        <ToolbarButton onClick={() => onCommand('formatBlock', 'H2')} icon={H2Icon} label="Heading 2" isActive={false} />
      </div>
      <div className="w-px h-5 bg-slate-200 mx-1" />
      <div className="flex items-center gap-1 px-1">
        <ToolbarButton onClick={() => onCommand('bold')} icon={BoldIcon} label="Bold" isActive={activeFormats.includes('bold')} />
        <ToolbarButton onClick={() => onCommand('italic')} icon={ItalicIcon} label="Italic" isActive={activeFormats.includes('italic')} />
        <ToolbarButton onClick={() => onCommand('underline')} icon={UnderlineIcon} label="Underline" isActive={activeFormats.includes('underline')} />
        <ToolbarButton onClick={() => onCommand('strikeThrough')} icon={StrikethroughIcon} label="Strikethrough" isActive={activeFormats.includes('strikeThrough')} />
      </div>
      <div className="w-px h-5 bg-slate-200 mx-1" />
      <div className="flex items-center gap-1 px-1">
        <ToolbarButton onClick={() => onCommand('justifyLeft')} icon={AlignLeftIcon} label="Align Left" isActive={activeFormats.includes('justifyLeft')} />
        <ToolbarButton onClick={() => onCommand('justifyCenter')} icon={AlignCenterIcon} label="Align Center" isActive={activeFormats.includes('justifyCenter')} />
        <ToolbarButton onClick={() => onCommand('justifyRight')} icon={AlignRightIcon} label="Align Right" isActive={activeFormats.includes('justifyRight')} />
      </div>
      <div className="w-px h-5 bg-slate-200 mx-1" />
      <div className="flex items-center gap-1 px-1">
        <ToolbarButton onClick={() => onCommand('insertUnorderedList')} icon={ListIcon} label="Bullet List" isActive={activeFormats.includes('insertUnorderedList')} />
        <ToolbarButton onClick={() => onCommand('formatBlock', 'BLOCKQUOTE')} icon={QuoteIcon} label="Quote Block" isActive={activeFormats.includes('formatBlock')} />
        <ToolbarButton 
          onClick={() => {
            const url = prompt('Enter the URL:');
            if (url) onCommand('createLink', url);
          }} 
          icon={LinkIcon} 
          label="Insert Link" 
          isActive={false} 
        />
      </div>
      <div className="ml-auto flex items-center gap-1">
        <ToolbarButton onClick={() => onCommand('undo')} icon={UndoIcon} label="Undo" isActive={false} />
        <ToolbarButton onClick={() => onCommand('redo')} icon={RedoIcon} label="Redo" isActive={false} />
        <ToolbarButton onClick={() => onCommand('removeFormat')} icon={EraserIcon} label="Clear Formatting" isActive={false} />
      </div>
    </div>
  )
};

const CharCounter = ({ current, recommended, label }: { current: number, recommended: number, label: string }) => (
  <div className="flex items-center justify-between mb-1">
    <label className="block text-[9px] font-extrabold text-slate-300 uppercase tracking-widest">{label}</label>
    <span className={`text-[9px] font-bold transition-colors ${current > recommended ? 'text-orange-500' : 'text-slate-400'}`}>
      {current} / {recommended}
    </span>
  </div>
);

// --- Landing Page Component ---

interface LandingFeatureDetail {
  id: string;
  icon: React.ElementType;
  title: string;
  desc: string;
  howItWorks: string[];
  outline: string;
}

const LANDING_FEATURES_DETAILS: LandingFeatureDetail[] = [
  {
    id: 'ai-copy',
    icon: ZapIcon,
    title: "AI Copy Engine",
    desc: "Generate professional, industry-specific newsletters and emails in seconds using the latest Gemini models.",
    howItWorks: [
      "Select your trade and target audience",
      "Choose a specialized topic or promo focus",
      "AI crafts a 3-part drip or a single newsletter blast",
      "One-click edit and branding application"
    ],
    outline: "Our engine analyzes thousands of successful trade service campaigns to draft high-conversion copy that sounds like a local pro, not a robot."
  },
  {
    id: 'blueprints',
    icon: LayoutIcon,
    title: "Pro Blueprints",
    desc: "Access a library of hand-curated templates designed for contractors and tradespeople.",
    howItWorks: [
      "Browse seasonal and service-specific blueprints",
      "Select a proven structure for your service",
      "Auto-inject your business name and location",
      "Fully editable rich-text interface"
    ],
    outline: "Blueprints are pre-structured layouts for common trade events like emergency calls, seasonal maintenance, and referral requests."
  },
  {
    id: 'local',
    icon: MapPinIcon,
    title: "Local Relevance",
    desc: "Automatically include local markers to build deep trust with neighborhood clients.",
    howItWorks: [
      "Define your primary service region",
      "AI inserts neighborhood references",
      "Localized subject lines for higher open rates",
      "Community-focused calls to action"
    ],
    outline: "Localization is the #1 trust factor for home services. We make sure every recipient knows you're just down the street."
  },
  {
    id: 'drips',
    icon: MailIcon,
    title: "Drip Sequences",
    desc: "Automated multi-day follow-ups that turn inquiries into booked appointments.",
    howItWorks: [
      "Day 1: The Hook & Introduction",
      "Day 2: Value & Education",
      "Day 3: The Closing Offer",
      "Scheduled delivery for maximum impact"
    ],
    outline: "Most leads go cold without follow-up. Our automated sequences keep your business top-of-mind during the decision window."
  },
  {
    id: 'pro-status',
    icon: ShieldCheckIcon,
    title: "Pro Status Branding",
    desc: "Set your brand identity once and apply it to every piece of content you generate.",
    howItWorks: [
      "Upload your company profile and service list",
      "Choose a professional brand palette",
      "Consistent tone of voice across all channels",
      "High-end visual aesthetic for all outreach"
    ],
    outline: "A consistent brand builds confidence. We ensure your marketing materials match the quality of your actual trade work."
  },
  {
    id: 'targeting',
    icon: TargetIcon,
    title: "Smart Targeting",
    desc: "Segment your messaging for residential, commercial, or professional audiences.",
    howItWorks: [
      "Choose from predefined trade segments",
      "Tailor language for property managers vs homeowners",
      "Specific technical depth based on audience",
      "Audience-driven subject line optimization"
    ],
    outline: "A property manager needs different info than a first-time homeowner. We help you speak the right language to the right person."
  }
];

const LandingPage = ({ onLaunch, brandColor }: { onLaunch: () => void, brandColor: string }) => {
  const [selectedFeature, setSelectedFeature] = useState<LandingFeatureDetail | null>(null);

  return (
    <div className="min-h-screen bg-white text-slate-900 selection:bg-blue-100 animate-fade-in-scale">
      {/* Header */}
      <nav className="max-w-7xl mx-auto px-6 py-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl shadow-button text-white" style={{ backgroundColor: brandColor }}>
            <BriefcaseIcon className="w-6 h-6" />
          </div>
          <span className="text-xl font-black tracking-tighter text-slate-950">TradeStack</span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm font-bold text-slate-500">
          <a href="#features" className="hover:text-slate-900 transition-colors">Features</a>
          <a href="#pricing" className="hover:text-slate-900 transition-colors">Pricing</a>
        </div>
        <button 
          onClick={onLaunch}
          className="px-6 py-2.5 rounded-xl text-sm font-bold text-white shadow-button hover:scale-105 active:scale-95 transition-all"
          style={{ backgroundColor: brandColor }}
        >
          Launch Platform
        </button>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 py-20 lg:py-32 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
        <div className="space-y-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-100 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            AI-Powered Growth Engine
          </div>
          <h1 className="text-5xl lg:text-7xl font-black tracking-tight leading-[1.1] text-slate-950">
            Marketing Automation for the <span style={{ color: brandColor }}>Modern Trade.</span>
          </h1>
          <p className="text-lg text-slate-500 max-w-lg font-medium leading-relaxed">
            Stop struggling with copywriting. Generate professional newsletters, drip campaigns, and localized outreach for your contracting business in seconds.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <button 
              onClick={onLaunch}
              className="px-8 py-4 rounded-2xl text-lg font-bold text-white shadow-elevated hover:scale-105 transition-all flex items-center justify-center gap-3"
              style={{ backgroundColor: brandColor }}
            >
              Start Free Trial
              <ArrowRightIcon className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-4 px-6 py-4 rounded-2xl border border-slate-100 bg-white">
              <div className="flex -space-x-2">
                {[1,2,3].map(i => (
                  <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-slate-100" />
                ))}
              </div>
              <div className="text-[10px] font-bold text-slate-400 leading-tight uppercase tracking-wider">
                Trusted by 500+ <br/> local businesses
              </div>
            </div>
          </div>
        </div>
        <div className="relative">
          <div className="absolute -inset-4 bg-slate-100 rounded-[3rem] -rotate-2 -z-10" />
          <div className="bg-white p-2 rounded-[2.5rem] shadow-elevated border border-slate-50 overflow-hidden">
            <div className="bg-slate-50 rounded-[2rem] p-8 aspect-video flex flex-col justify-center gap-6">
              <div className="space-y-3">
                <div className="h-4 w-32 bg-slate-200 rounded-full animate-pulse" />
                <div className="h-10 w-full bg-white rounded-2xl shadow-sm" />
                <div className="h-24 w-full bg-white rounded-2xl shadow-sm" />
              </div>
              <div className="flex gap-3">
                <div className="h-10 flex-1 bg-blue-500 rounded-xl" />
                <div className="h-10 w-24 bg-slate-200 rounded-xl" />
              </div>
            </div>
          </div>
          {/* Floating tags */}
          <div className="absolute top-10 -right-8 p-4 bg-white shadow-elevated rounded-2xl border border-slate-100 flex items-center gap-3 animate-bounce" style={{ animationDuration: '3s' }}>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <TrendingUpIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black">+24% Lead Rate</div>
              <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">AI Optimized</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="bg-slate-50 py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center space-y-4 mb-20">
            <h2 className="text-3xl font-black tracking-tight text-slate-950">Industrial Grade Tools</h2>
            <p className="text-slate-500 font-medium">Click a tool below for a detailed outline of its core functionality.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {LANDING_FEATURES_DETAILS.map((f, i) => (
              <button 
                key={i} 
                onClick={() => setSelectedFeature(f)}
                className="p-8 bg-white rounded-3xl border border-slate-100 shadow-modern hover:shadow-elevated transition-all group text-left outline-none focus:ring-4"
                style={{ '--tw-ring-color': brandColor + '20' } as any}
              >
                <div className="w-12 h-12 rounded-2xl mb-6 flex items-center justify-center transition-transform group-hover:scale-110" style={{ backgroundColor: brandColor + '10', color: brandColor }}>
                  <f.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-black mb-2 flex items-center justify-between">
                  {f.title}
                  <PlusIcon className="w-4 h-4 text-slate-300 group-hover:text-slate-900 transition-colors" />
                </h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">{f.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Detail Modal */}
      {selectedFeature && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md animate-fade-in-scale">
          <div className="bg-white rounded-[2rem] shadow-elevated max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-white/20">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl" style={{ backgroundColor: brandColor + '10', color: brandColor }}>
                  <selectedFeature.icon className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-950">{selectedFeature.title}</h3>
                  <p className="text-sm text-slate-500 font-medium">Platform Deep Dive</p>
                </div>
              </div>
              <button onClick={() => setSelectedFeature(null)} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-900 transition-all">
                <PlusIcon className="w-8 h-8 rotate-45" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 space-y-10">
              <section className="space-y-4">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Outline</h4>
                <p className="text-lg text-slate-700 font-medium leading-relaxed italic">"{selectedFeature.outline}"</p>
              </section>

              <section className="space-y-4">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">How It Works</h4>
                <div className="grid grid-cols-1 gap-4">
                  {selectedFeature.howItWorks.map((step, idx) => (
                    <div key={idx} className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-black text-white" style={{ backgroundColor: brandColor }}>
                        {idx + 1}
                      </div>
                      <p className="text-sm font-bold text-slate-800">{step}</p>
                    </div>
                  ))}
                </div>
              </section>

              <div className="p-6 rounded-3xl bg-blue-50 border border-blue-100 flex items-start gap-4">
                <LightbulbIcon className="w-6 h-6 text-blue-600 shrink-0 mt-1" />
                <div>
                  <h5 className="text-sm font-black text-blue-900">Pro Tip</h5>
                  <p className="text-sm text-blue-700 font-medium leading-relaxed">Combine this with our local relevance engine to see an average 15% increase in email click-through rates.</p>
                </div>
              </div>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-center">
              <button 
                onClick={onLaunch}
                className="px-10 py-4 rounded-2xl font-bold text-white shadow-button hover:scale-[1.02] transition-all"
                style={{ backgroundColor: brandColor }}
              >
                Launch Tool Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pricing Section Mockup */}
      <section id="pricing" className="py-24 max-w-7xl mx-auto px-6">
        <div className="text-center space-y-4 mb-20">
          <h2 className="text-3xl font-black tracking-tight text-slate-950">Simple Industrial Pricing.</h2>
          <p className="text-slate-500 font-medium">Transparent plans for growing trade businesses.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="p-10 rounded-[2.5rem] border border-slate-100 bg-white shadow-modern flex flex-col items-center text-center">
            <h3 className="text-lg font-black mb-2 uppercase tracking-tight">Essential</h3>
            <div className="text-4xl font-black mb-6">$0<span className="text-sm font-bold text-slate-400 tracking-normal">/mo</span></div>
            <ul className="space-y-4 mb-10 text-sm font-medium text-slate-500 w-full">
              <li>Up to 3 AI generations/mo</li>
              <li>Basic Blueprints</li>
              <li>Standard Library</li>
            </ul>
            <button onClick={onLaunch} className="w-full py-4 rounded-2xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition-all">Start Free</button>
          </div>
          <div className="p-10 rounded-[2.5rem] border-2 bg-white shadow-elevated flex flex-col items-center text-center relative" style={{ borderColor: brandColor }}>
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-1 rounded-full text-[10px] font-black uppercase text-white tracking-widest" style={{ backgroundColor: brandColor }}>Most Popular</div>
            <h3 className="text-lg font-black mb-2 uppercase tracking-tight">Professional</h3>
            <div className="text-4xl font-black mb-6">$49<span className="text-sm font-bold text-slate-400 tracking-normal">/mo</span></div>
            <ul className="space-y-4 mb-10 text-sm font-medium text-slate-500 w-full">
              <li>Unlimited AI generations</li>
              <li>All Pro Blueprints</li>
              <li>Automated Drip Sequences</li>
              <li>Priority Support</li>
            </ul>
            <button onClick={onLaunch} className="w-full py-4 rounded-2xl text-white font-bold shadow-button hover:scale-105 transition-all" style={{ backgroundColor: brandColor }}>Get Pro</button>
          </div>
          <div className="p-10 rounded-[2.5rem] border border-slate-100 bg-white shadow-modern flex flex-col items-center text-center">
            <h3 className="text-lg font-black mb-2 uppercase tracking-tight">Enterprise</h3>
            <div className="text-4xl font-black mb-6">Custom</div>
            <ul className="space-y-4 mb-10 text-sm font-medium text-slate-500 w-full">
              <li>Multi-location Support</li>
              <li>API Access</li>
              <li>Dedicated Account Manager</li>
              <li>Custom Blueprints</li>
            </ul>
            <button onClick={onLaunch} className="w-full py-4 rounded-2xl bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 transition-all">Contact Sales</button>
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <section className="py-32 bg-white">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-12">
          <h2 className="text-4xl lg:text-5xl font-black tracking-tight leading-tight">
            Ready to scale your <span style={{ color: brandColor }}>local empire?</span>
          </h2>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button 
              onClick={onLaunch}
              className="px-10 py-5 rounded-2xl text-xl font-bold text-white shadow-elevated hover:scale-105 transition-all"
              style={{ backgroundColor: brandColor }}
            >
              Get Started for Free
            </button>
            <button className="px-10 py-5 rounded-2xl text-xl font-bold text-slate-600 bg-slate-50 hover:bg-slate-100 transition-all">
              Book a Demo
            </button>
          </div>
          <p className="text-slate-400 font-medium text-sm">No credit card required. Cancel anytime.</p>
        </div>
      </section>

      {/* Simple Footer */}
      <footer className="bg-white border-t border-slate-50 py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-3">
             <BriefcaseIcon className="w-5 h-5 text-slate-300" />
             <span className="font-black text-slate-900 tracking-tighter">TradeStack</span>
          </div>
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            © 2024 TradeStack Technologies. All Rights Reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

// --- Library Component ---

const Library = ({ 
  savedCampaigns, 
  onDelete, 
  onSchedule,
  brandColor,
  onSave,
  industry
}: { 
  savedCampaigns: SavedCampaign[], 
  onDelete: (id: string) => void,
  onSchedule: (id: string, date: string) => void,
  brandColor: string,
  onSave: (campaign: GeneratedCampaign, title: string) => void,
  industry: Industry
}) => {
  const [schedulingId, setSchedulingId] = useState<string | null>(null);
  const [viewingCampaign, setViewingCampaign] = useState<SavedCampaign | null>(null);
  const [activeEmailPreview, setActiveEmailPreview] = useState(0);
  const [scheduleDate, setScheduleDate] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  
  const [newCampaign, setNewCampaign] = useState<{title: string, subject: string, preheader: string, body: string}>({
    title: "",
    subject: "",
    preheader: "",
    body: ""
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      type: 'newsletter',
      emails: [{
        subject: newCampaign.subject,
        preheader: newCampaign.preheader,
        body: newCampaign.body || "<p>New campaign content...</p>"
      }]
    }, newCampaign.title);
    setIsCreating(false);
    setNewCampaign({ title: "", subject: "", preheader: "", body: "" });
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (schedulingId && scheduleDate) {
      onSchedule(schedulingId, scheduleDate);
      setSchedulingId(null);
      setScheduleDate("");
    }
  };

  return (
    <div className="animate-fade-in-scale">
      <div className="bg-white rounded-2xl shadow-modern border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
           <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl shadow-sm" style={{ backgroundColor: brandColor + '10', color: brandColor }}>
                <BookmarkIcon className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Content Library</h1>
                <p className="text-xs text-slate-500 font-medium">Your archive of professional outreach blueprints.</p>
              </div>
           </div>
           <div className="flex items-center gap-6">
             <button 
               onClick={() => setIsCreating(true)}
               className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-button hover:scale-105 active:scale-95 transition-all"
               style={{ backgroundColor: brandColor }}
             >
               <PlusIcon className="w-4 h-4" />
               Create New
             </button>
             <div className="hidden sm:block text-right">
               <div className="text-xl font-bold text-slate-900">{savedCampaigns.length}</div>
               <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Stored Items</div>
             </div>
           </div>
        </div>

        <div className="p-6 bg-slate-50/30">
          {savedCampaigns.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center text-center">
              <div className="p-6 bg-white rounded-full shadow-sm mb-4">
                 <MailIcon className="w-8 h-8 text-slate-200" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Library is empty</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">Generate campaigns in Marketing to see them here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedCampaigns.map((campaign) => (
                <div 
                  key={campaign.id} 
                  className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-elevated transition-all duration-300 group flex flex-col overflow-hidden"
                >
                  <div 
                    onClick={() => { setViewingCampaign(campaign); setActiveEmailPreview(0); }}
                    className="p-5 border-b border-slate-50 cursor-pointer flex-1"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-widest shadow-sm" style={{ backgroundColor: brandColor + '10', color: brandColor }}>
                        {campaign.type === 'drip_sequence' ? 'Sequence' : 'Single'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {campaign.status === 'scheduled' && (
                          <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                            <ClockIcon className="w-2.5 h-2.5" />
                            {new Date(campaign.scheduledAt!).toLocaleDateString()}
                          </span>
                        )}
                        <button 
                          onClick={(e) => { e.stopPropagation(); onDelete(campaign.id); }}
                          className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <h4 className="font-bold text-slate-900 text-sm line-clamp-2 leading-snug group-hover:text-slate-950 transition-colors">{campaign.title}</h4>
                    <p className="text-[10px] text-slate-400 mt-2 font-semibold uppercase tracking-wider">{campaign.industry} • {new Date(campaign.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="px-5 py-3 bg-slate-50/50 flex items-center justify-between">
                    <button 
                      onClick={() => {
                        const email = campaign.emails[0];
                        navigator.clipboard.writeText(`Subject: ${email.subject}\n\n${email.body}`);
                        alert("Copied!");
                      }}
                      className="text-[10px] font-bold text-slate-500 hover:text-slate-900 flex items-center gap-1.5 transition-colors"
                    >
                      <CopyIcon className="w-3 h-3" />
                      Copy
                    </button>
                    {campaign.status !== 'scheduled' ? (
                      <button 
                        onClick={() => setSchedulingId(campaign.id)}
                        className="text-[10px] font-bold text-white px-3 py-1.5 rounded-lg transition-all shadow-sm hover:scale-105 active:scale-95"
                        style={{ backgroundColor: brandColor }}
                      >
                        Schedule
                      </button>
                    ) : (
                      <span className="text-[10px] font-extrabold text-slate-300 uppercase tracking-wider">Scheduled</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Campaign Detailed Preview Modal */}
      {viewingCampaign && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-fade-in-scale">
          <div className="bg-white rounded-3xl shadow-elevated max-w-4xl w-full max-h-[85vh] overflow-hidden flex flex-col border border-white/20">
             <div className="bg-slate-50/50 border-b border-slate-100 p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-2.5 bg-white rounded-xl shadow-sm border border-slate-100">
                    {viewingCampaign.type === 'drip_sequence' ? <ZapIcon className="w-6 h-6" style={{ color: brandColor }} /> : <MailIcon className="w-6 h-6 text-slate-600" />}
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">{viewingCampaign.title}</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{viewingCampaign.industry}</span>
                      <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                      <span className="text-[10px] text-slate-400 font-medium">Saved {new Date(viewingCampaign.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => setViewingCampaign(null)}
                  className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-900 transition-all duration-200"
                >
                  <PlusIcon className="w-6 h-6 rotate-45" />
                </button>
             </div>

             <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
                {viewingCampaign.type === 'drip_sequence' && (
                  <div className="lg:w-52 bg-slate-50 border-r border-slate-100 p-4 space-y-1.5">
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-3">Sequence Stages</p>
                    {viewingCampaign.emails.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveEmailPreview(idx)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                          activeEmailPreview === idx 
                            ? 'bg-white shadow-sm ring-1 ring-slate-100' 
                            : 'text-slate-500 hover:bg-white/50'
                        }`}
                        style={{ color: activeEmailPreview === idx ? brandColor : undefined }}
                      >
                        {idx === 0 ? 'Day 1: Hook' : idx === 1 ? 'Day 2: Value' : 'Day 3: Close'}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto p-6 lg:p-8 bg-white">
                   <div className="max-w-xl mx-auto space-y-6">
                      <div className="space-y-4">
                        <div>
                          <label className="text-[9px] font-extrabold text-slate-300 uppercase tracking-widest block mb-1">Subject Line</label>
                          <p className="text-lg font-extrabold text-slate-900 leading-tight">{viewingCampaign.emails[activeEmailPreview].subject}</p>
                        </div>
                        <div>
                          <label className="text-[9px] font-extrabold text-slate-300 uppercase tracking-widest block mb-1">Preheader Text</label>
                          <p className="text-sm text-slate-500 font-medium">{viewingCampaign.emails[activeEmailPreview].preheader}</p>
                        </div>
                      </div>
                      <div className="h-px bg-slate-100 w-full" />
                      <div 
                        className="prose prose-slate prose-sm max-w-none prose-p:leading-relaxed prose-headings:font-extrabold"
                        dangerouslySetInnerHTML={{ __html: viewingCampaign.emails[activeEmailPreview].body }}
                      />
                   </div>
                </div>
             </div>

             <div className="bg-slate-50/50 border-t border-slate-100 p-6 flex items-center justify-between">
                <button 
                  onClick={() => { onDelete(viewingCampaign.id); setViewingCampaign(null); }}
                  className="text-[10px] font-bold text-red-500 hover:bg-red-50 px-3 py-2 rounded-xl transition-all flex items-center gap-1.5"
                >
                  <TrashIcon className="w-3 h-3" />
                  Delete
                </button>
                <div className="flex gap-2">
                   <button 
                    onClick={() => {
                        const email = viewingCampaign.emails[activeEmailPreview];
                        navigator.clipboard.writeText(`Subject: ${email.subject}\n\n${email.body}`);
                        alert("Copied!");
                    }}
                    className="flex items-center gap-1.5 text-[10px] font-bold text-slate-700 bg-white border border-slate-200 px-4 py-2 rounded-xl hover:bg-slate-50 transition-all shadow-sm"
                  >
                    <CopyIcon className="w-3 h-3" />
                    Copy
                  </button>
                  {viewingCampaign.status !== 'scheduled' && (
                    <button 
                      onClick={() => { setSchedulingId(viewingCampaign.id); setViewingCampaign(null); }}
                      className="flex items-center gap-1.5 text-[10px] font-bold text-white px-5 py-2 rounded-xl transition-all shadow-button hover:scale-[1.02] active:scale-95"
                      style={{ backgroundColor: brandColor }}
                    >
                      <CalendarIcon className="w-3 h-3" />
                      Schedule
                    </button>
                  )}
                </div>
             </div>
          </div>
        </div>
      )}

      {schedulingId && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-fade-in-scale">
          <div className="bg-white rounded-3xl shadow-elevated max-w-sm w-full p-8 border border-white/20">
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">Schedule Outreach</h3>
            <p className="text-xs text-slate-500 mb-6 font-medium">Choose a delivery time.</p>
            <form onSubmit={handleScheduleSubmit} className="space-y-6">
              <div>
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-2">Delivery Time</label>
                <input
                  type="datetime-local"
                  required
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 focus:ring-4 focus:bg-white outline-none transition-all"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  style={{ '--tw-ring-color': brandColor + '20' } as any}
                />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setSchedulingId(null)} className="flex-1 py-3 px-4 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50 transition-all">Cancel</button>
                <button type="submit" className="flex-1 py-3 px-4 text-white rounded-xl text-xs font-bold shadow-button hover:scale-[1.02] active:scale-95 transition-all" style={{ backgroundColor: brandColor }}>Confirm</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isCreating && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-fade-in-scale">
          <div className="bg-white rounded-3xl shadow-elevated max-w-lg w-full p-8 border border-white/20 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Manual Entry</h3>
                <p className="text-xs text-slate-500 font-medium">Add a custom campaign to your library.</p>
              </div>
              <button onClick={() => setIsCreating(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-400">
                <PlusIcon className="w-6 h-6 rotate-45" />
              </button>
            </div>
            
            <form onSubmit={handleCreateSubmit} className="space-y-5">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Internal Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Summer Promo 2024"
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 focus:ring-4 focus:bg-white outline-none transition-all"
                  value={newCampaign.title}
                  onChange={(e) => setNewCampaign({...newCampaign, title: e.target.value})}
                  style={{ '--tw-ring-color': brandColor + '10' } as any}
                />
              </div>
              
              <div className="space-y-1.5">
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Subject Line</label>
                <input
                  type="text"
                  required
                  placeholder="The hook for your customers"
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 focus:ring-4 focus:bg-white outline-none transition-all"
                  value={newCampaign.subject}
                  onChange={(e) => setNewCampaign({...newCampaign, subject: e.target.value})}
                  style={{ '--tw-ring-color': brandColor + '10' } as any}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Preheader</label>
                <input
                  type="text"
                  placeholder="Short summary text"
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 focus:ring-4 focus:bg-white outline-none transition-all"
                  value={newCampaign.preheader}
                  onChange={(e) => setNewCampaign({...newCampaign, preheader: e.target.value})}
                  style={{ '--tw-ring-color': brandColor + '10' } as any}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Message Body (HTML)</label>
                <textarea
                  rows={6}
                  placeholder="<p>Hello neighbor...</p>"
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 focus:ring-4 focus:bg-white outline-none transition-all font-mono"
                  value={newCampaign.body}
                  onChange={(e) => setNewCampaign({...newCampaign, body: e.target.value})}
                  style={{ '--tw-ring-color': brandColor + '10' } as any}
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsCreating(false)} className="flex-1 py-3 px-4 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50 transition-all">Cancel</button>
                <button type="submit" className="flex-1 py-3 px-4 text-white rounded-xl text-xs font-bold shadow-button hover:scale-[1.02] active:scale-95 transition-all" style={{ backgroundColor: brandColor }}>Save to Library</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// --- Admin Component ---

const Admin = ({ 
  companyName, 
  industry, 
  location, 
  brandColor,
  onUpdate 
}: { 
  companyName: string, 
  industry: Industry, 
  location: string, 
  brandColor: string,
  onUpdate: (data: any) => void 
}) => {
  return (
    <div className="animate-fade-in-scale">
       <div className="bg-white rounded-2xl shadow-modern border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100">
           <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl shadow-sm" style={{ backgroundColor: brandColor + '10', color: brandColor }}>
                <SettingsIcon className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">System Configuration</h1>
                <p className="text-xs text-slate-500 font-medium">Personalize your TradeStack environment.</p>
              </div>
           </div>
        </div>

        <div className="p-6 space-y-10">
          <section className="space-y-6">
            <div className="flex items-center gap-2">
               <div className="w-1 h-5 rounded-full" style={{ backgroundColor: brandColor }} />
               <h3 className="text-base font-bold text-slate-900">Core Identity</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Business Name</label>
                <input
                  type="text"
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 focus:ring-4 focus:bg-white outline-none transition-all"
                  value={companyName}
                  onChange={(e) => onUpdate({ companyName: e.target.value })}
                  style={{ '--tw-ring-color': brandColor + '10' } as any}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Service Region</label>
                <input
                  type="text"
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 focus:ring-4 focus:bg-white outline-none transition-all"
                  value={location}
                  onChange={(e) => onUpdate({ location: e.target.value })}
                  style={{ '--tw-ring-color': brandColor + '10' } as any}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Trade Category</label>
                <select
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 focus:ring-4 focus:bg-white outline-none transition-all appearance-none"
                  value={industry}
                  onChange={(e) => onUpdate({ industry: e.target.value })}
                  style={{ '--tw-ring-color': brandColor + '10' } as any}
                >
                  {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
                </select>
              </div>
            </div>
          </section>

          <section className="space-y-6">
             <div className="flex items-center gap-2">
               <div className="w-1 h-5 rounded-full" style={{ backgroundColor: brandColor }} />
               <h3 className="text-base font-bold text-slate-900">Brand Palette</h3>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
               {BRAND_COLORS.map(color => (
                 <button
                   key={color.name}
                   onClick={() => onUpdate({ brandColor: color.value })}
                   className={`group relative p-4 rounded-2xl border-2 transition-all duration-300 flex flex-col items-center justify-center gap-2 ${
                     brandColor === color.value 
                       ? 'shadow-modern scale-105 border-slate-900 bg-white' 
                       : 'border-transparent bg-slate-50 hover:bg-white hover:shadow-sm'
                   }`}
                 >
                    <div className="w-8 h-8 rounded-xl shadow-sm rotate-3 group-hover:rotate-12 transition-transform duration-300" style={{ backgroundColor: color.value }} />
                    <span className="text-[8px] font-extrabold text-slate-400 uppercase tracking-wider text-center">{color.name.split(' ')[0]}</span>
                    {brandColor === color.value && (
                      <div className="absolute -top-1.5 -right-1.5 bg-slate-900 text-white p-0.5 rounded-full shadow-sm">
                        <CheckIcon className="w-2.5 h-2.5" />
                      </div>
                    )}
                 </button>
               ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

// --- Main Workspace Component ---

const Workspace = ({ 
  currentView, 
  industry, 
  companyName, 
  location, 
  brandColor,
  onEditProfile,
  onSaveCampaign,
  savedCampaigns,
  onDeleteSaved,
  onScheduleSaved,
  onUpdateSettings
}: { 
  currentView: string, 
  industry: Industry, 
  companyName: string, 
  location: string,
  brandColor: string,
  onEditProfile: () => void,
  onSaveCampaign: (campaign: GeneratedCampaign, title: string) => void,
  savedCampaigns: SavedCampaign[],
  onDeleteSaved: (id: string) => void,
  onScheduleSaved: (id: string, date: string) => void,
  onUpdateSettings: (data: any) => void
}) => {
  const [marketingMode, setMarketingMode] = useState<'templates' | 'custom'>('templates');
  const [activeTemplateIdx, setActiveTemplateIdx] = useState(0);

  const baseTemplates = useMemo(() => [
    {
      title: "Seasonal HVAC Tune-up",
      type: "Service Blast",
      subject: `Is your home ready for the season, ${location}?`,
      preheader: `Expert maintenance starting at special rates for ${location} residents.`,
      body: `Hi neighbor,<br><br>As the season shifts here in <strong>${location}</strong>, don't let your comfort take a backseat. At <strong>${companyName}</strong>, we're helping folks stay ahead of expensive repairs with our premium maintenance packages.<br><br>Click below to schedule your inspection before our calendar fills up!<br><br>Warmly,<br>The team at ${companyName}`
    },
    {
      title: "Project Milestone Shoutout",
      type: "Brand Awareness",
      subject: `Look what we just finished in ${location}`,
      preheader: `Check out our latest ${industry} project and see how we can transform your space.`,
      body: `Hi there!<br><br>We just wrapped up a major ${industry} project and the results are stunning. We're proud to serve the <strong>${location}</strong> community with top-tier craftsmanship.<br><br>Thinking of a similar project? Let's chat.<br><br>Best,<br>${companyName}`
    },
    {
      title: "The Referral Benefit",
      type: "Growth",
      subject: "A special thank you from us",
      preheader: `Refer a friend in ${location} and get an exclusive service credit.`,
      body: `Hi,<br><br>Our business grows on trust. If you loved our ${industry} work, tell a friend in ${location}. If they book, we'll send a special thank-you credit your way!<br><br>Thanks for being part of our story.<br><br>The ${companyName} Team`
    },
    {
      title: "Emergency Response",
      type: "Urgent Service",
      subject: `Need a hand with an urgent repair in ${location}?`,
      preheader: `Our priority team is standing by for ${industry} emergencies in ${location}.`,
      body: `Hi neighbor,<br><br>Sometimes problems can't wait until Monday. At <strong>${companyName}</strong>, we specialize in rapid-response <strong>${industry}</strong> solutions for homeowners in <strong>${location}</strong>.<br><br>Don't let a small leak or spark become a major renovation. Call our hotline now for immediate assistance.<br><br>Sincerely,<br>${companyName} Support`
    },
    {
      title: "Annual Safety Audit",
      type: "Preventative",
      subject: `Your ${industry} Safety Audit for ${location}`,
      preheader: `Schedule your annual inspection to protect your home and your wallet.`,
      body: `Hi neighbor,<br><br>When was the last time you had your <strong>${industry}</strong> systems professionally audited? At <strong>${companyName}</strong>, we recommend an annual checkup to ensure everything in your <strong>${location}</strong> property is running safely and efficiently.<br><br>Our comprehensive audit covers over 20 critical points of failure. Book your slot today!<br><br>Best,<br>The Inspectors at ${companyName}`
    }
  ], [industry, companyName, location]);

  const [editableTemplate, setEditableTemplate] = useState<EmailContent>(baseTemplates[0]);

  useEffect(() => {
    setEditableTemplate(baseTemplates[activeTemplateIdx]);
  }, [activeTemplateIdx, baseTemplates]);

  const [config, setConfig] = useState<CampaignConfig>({
    clientName: companyName,
    industry: industry,
    location: location,
    campaignType: 'newsletter',
    topic: INDUSTRY_OPTIONS[industry]?.topics[0] || '',
    audience: INDUSTRY_OPTIONS[industry]?.audiences[0] || '',
    tone: 'Professional'
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCampaign, setGeneratedCampaign] = useState<GeneratedCampaign | null>(null);
  const [activeEmailIndex, setActiveEmailIndex] = useState(0);
  const [activeFormats, setActiveFormats] = useState<string[]>([]);
  
  const editorRef = useRef<HTMLDivElement>(null);
  const templateEditorRef = useRef<HTMLDivElement>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const campaign = await generateCampaignContent(config);
      setGeneratedCampaign(campaign);
      setActiveEmailIndex(0);
    } catch (e) {
      alert("Failed to generate.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    checkFormats();
  };

  const checkFormats = () => {
    const formats = [];
    if (document.queryCommandState('bold')) formats.push('bold');
    if (document.queryCommandState('italic')) formats.push('italic');
    if (document.queryCommandState('underline')) formats.push('underline');
    if (document.queryCommandState('strikeThrough')) formats.push('strikeThrough');
    if (document.queryCommandState('justifyLeft')) formats.push('justifyLeft');
    if (document.queryCommandState('justifyCenter')) formats.push('justifyCenter');
    if (document.queryCommandState('justifyRight')) formats.push('justifyRight');
    if (document.queryCommandState('insertUnorderedList')) formats.push('insertUnorderedList');
    
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      let node = selection.anchorNode;
      while (node && node.parentElement) {
        if (node.nodeName === 'BLOCKQUOTE') {
          formats.push('formatBlock');
          break;
        }
        node = node.parentElement;
      }
    }
    setActiveFormats(formats);
  };

  const updateGeneratedEmail = (field: keyof EmailContent, value: string) => {
    if (!generatedCampaign) return;
    const updatedEmails = [...generatedCampaign.emails];
    updatedEmails[activeEmailIndex] = { ...updatedEmails[activeEmailIndex], [field]: value };
    setGeneratedCampaign({ ...generatedCampaign, emails: updatedEmails });
  };

  const updateEditableTemplate = (field: keyof EmailContent, value: string) => {
    setEditableTemplate(prev => ({ ...prev, [field]: value }));
  };

  if (currentView === 'library') {
    return <Library savedCampaigns={savedCampaigns} onDelete={onDeleteSaved} onSchedule={onScheduleSaved} brandColor={brandColor} onSave={onSaveCampaign} industry={industry} />;
  }

  if (currentView === 'admin') {
    return <Admin companyName={companyName} industry={industry} location={location} brandColor={brandColor} onUpdate={onUpdateSettings} />;
  }

  const featureMeta = FEATURES_LIST.find(f => f.id === currentView);

  return (
    <div className="animate-fade-in-scale space-y-6">
      <div className="bg-white rounded-2xl shadow-modern border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-50 bg-white">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl shadow-sm" style={{ backgroundColor: brandColor + '10', color: brandColor }}>
                  {featureMeta && <featureMeta.icon className="w-7 h-7" />}
                </div>
                <div>
                  <h1 className="text-xl font-extrabold text-slate-900 tracking-tight leading-none">{featureMeta?.title}</h1>
                  <p className="text-xs text-slate-500 mt-1 font-medium">{featureMeta?.description}</p>
                  <div className="flex items-center gap-3 mt-3">
                    <div className="flex items-center gap-1.5 px-2 py-0.5 bg-slate-50 rounded-lg border border-slate-100">
                      <BuildingIcon className="w-3 h-3 text-slate-400" />
                      <span className="text-[9px] font-bold text-slate-600 uppercase tracking-wider">{industry}</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2 py-0.5 bg-slate-50 rounded-lg border border-slate-100">
                      <MapPinIcon className="w-3 h-3 text-slate-400" />
                      <span className="text-[9px] font-bold text-slate-600 uppercase tracking-wider">{location}</span>
                    </div>
                  </div>
                </div>
              </div>
              <button onClick={onEditProfile} className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-4 py-2 rounded-xl hover:bg-slate-50 hover:text-slate-900 transition-all shadow-sm active:scale-95">
                <RefreshIcon className="w-3.5 h-3.5" /> Edit Profile
              </button>
            </div>
          </div>

          <div className="p-6 bg-slate-50/20">
            <div className="space-y-8">
                <div className="flex justify-center">
                  <div className="inline-flex bg-slate-100/80 backdrop-blur-sm p-1 rounded-xl border border-slate-200 shadow-inner">
                    <button onClick={() => setMarketingMode('templates')} className={`px-5 py-1.5 text-[10px] font-extrabold uppercase tracking-widest rounded-lg transition-all duration-300 ${marketingMode === 'templates' ? 'bg-white shadow-sm text-slate-950 scale-105' : 'text-slate-500 hover:text-slate-800'}`} style={{ color: marketingMode === 'templates' ? brandColor : undefined }}>Blueprints</button>
                    <button onClick={() => setMarketingMode('custom')} className={`px-5 py-1.5 text-[10px] font-extrabold uppercase tracking-widest rounded-lg transition-all duration-300 ${marketingMode === 'custom' ? 'bg-white shadow-sm text-slate-950 scale-105' : 'text-slate-500 hover:text-slate-800'}`} style={{ color: marketingMode === 'custom' ? brandColor : undefined }}>AI Lab</button>
                  </div>
                </div>

                {marketingMode === 'templates' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      <div className="lg:col-span-4 space-y-3 max-h-[600px] overflow-y-auto pr-1 no-scrollbar">
                        {baseTemplates.map((template, idx) => (
                          <button key={idx} onClick={() => setActiveTemplateIdx(idx)} className={`w-full text-left p-4 rounded-xl border transition-all duration-300 ${activeTemplateIdx === idx ? 'bg-white shadow-modern scale-[1.02] border-transparent' : 'bg-white/50 border-slate-200 hover:border-slate-300 hover:shadow-sm'}`}>
                            <div className="flex items-center justify-between mb-2">
                               <span className="text-[8px] font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-widest" style={{ backgroundColor: brandColor + '10', color: brandColor }}>{template.type}</span>
                               {activeTemplateIdx === idx && <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: brandColor }} />}
                            </div>
                            <h4 className={`font-bold text-sm leading-tight ${activeTemplateIdx === idx ? 'text-slate-950' : 'text-slate-600'}`}>{template.title}</h4>
                          </button>
                        ))}
                      </div>

                      <div className="lg:col-span-8">
                        <div className="bg-white rounded-2xl shadow-modern border border-slate-100 flex flex-col h-full overflow-hidden">
                          <div className="p-6 border-b border-slate-50 bg-white space-y-4">
                            <div>
                              <CharCounter current={editableTemplate.subject.length} recommended={60} label="Subject Line" />
                              <input 
                                type="text" 
                                className="w-full font-extrabold text-slate-900 placeholder:text-slate-200 border-none p-0 focus:ring-0 text-lg outline-none tracking-tight leading-tight" 
                                value={editableTemplate.subject} 
                                onChange={(e) => updateEditableTemplate('subject', e.target.value)} 
                              />
                            </div>
                            <div>
                              <CharCounter current={editableTemplate.preheader.length} recommended={140} label="Preheader" />
                              <input 
                                type="text" 
                                className="w-full text-slate-500 font-medium placeholder:text-slate-200 border-none p-0 focus:ring-0 outline-none text-xs" 
                                value={editableTemplate.preheader} 
                                onChange={(e) => updateEditableTemplate('preheader', e.target.value)} 
                              />
                            </div>
                          </div>
                          <div className="flex-1 flex flex-col min-h-[300px]">
                            <RichTextToolbar onCommand={handleCommand} activeFormats={activeFormats} />
                            <div 
                              className="flex-1 p-6 overflow-y-auto outline-none prose prose-slate prose-sm max-w-none prose-p:leading-relaxed prose-headings:font-extrabold cursor-text h-full" 
                              contentEditable 
                              ref={templateEditorRef} 
                              dangerouslySetInnerHTML={{ __html: editableTemplate.body }} 
                              onInput={(e) => updateEditableTemplate('body', e.currentTarget.innerHTML)} 
                              onKeyUp={checkFormats} 
                              onMouseUp={checkFormats} 
                            />
                          </div>
                          <div className="bg-slate-50/50 border-t border-slate-50 p-4 flex justify-end gap-3">
                            <button className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600 px-4 py-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all shadow-sm active:scale-95" onClick={() => { navigator.clipboard.writeText(`Subject: ${editableTemplate.subject}\n\n${templateEditorRef.current?.innerText || ''}`); alert("Copied!"); }}><CopyIcon className="w-3 h-3" /> Copy</button>
                            <button className="flex items-center gap-1.5 text-[10px] font-bold text-white px-5 py-2 rounded-xl transition-all shadow-button hover:scale-[1.02] active:scale-95" style={{ backgroundColor: brandColor }} onClick={() => onSaveCampaign({ type: 'newsletter', emails: [editableTemplate] }, editableTemplate.subject)}><SaveIcon className="w-3 h-3" /> Archive</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {marketingMode === 'custom' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-4 space-y-4">
                      <div className="bg-white p-6 rounded-2xl shadow-modern border border-slate-100">
                        <div className="flex items-center gap-2 mb-6">
                          <ZapIcon className="w-5 h-5" style={{ color: brandColor }} />
                          <h3 className="font-extrabold text-slate-900 text-sm tracking-tight">AI Content Engine</h3>
                        </div>
                        <div className="space-y-4">
                          <div className="space-y-1.5">
                            <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Focus</label>
                            <select className="w-full bg-slate-50 border border-slate-100 font-bold py-2.5 px-3 rounded-xl outline-none text-xs shadow-inner appearance-none" value={config.topic} onChange={(e) => setConfig({...config, topic: e.target.value})}>
                              {INDUSTRY_OPTIONS[industry as Industry]?.topics.map((opt, i) => <option key={i} value={opt}>{opt}</option>)}
                            </select>
                          </div>
                          <div className="space-y-1.5">
                            <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Demographic</label>
                            <select className="w-full bg-slate-50 border border-slate-100 font-bold py-2.5 px-3 rounded-xl outline-none text-xs shadow-inner appearance-none" value={config.audience} onChange={(e) => setConfig({...config, audience: e.target.value})}>
                              {INDUSTRY_OPTIONS[industry as Industry]?.audiences.map((opt, i) => <option key={i} value={opt}>{opt}</option>)}
                            </select>
                          </div>
                          <div className="space-y-1.5">
                            <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Outreach Style</label>
                            <select className="w-full bg-slate-50 border border-slate-100 font-bold py-2.5 px-3 rounded-xl outline-none text-xs shadow-inner appearance-none" value={config.tone} onChange={(e) => setConfig({...config, tone: e.target.value})}>
                              {TONES.map((t) => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                          <div className="space-y-2">
                            <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Architecture</label>
                            <div className="flex bg-slate-100/80 p-1 rounded-xl border border-slate-200 shadow-inner">
                              <button onClick={() => setConfig({...config, campaignType: 'newsletter'})} className={`flex-1 py-2 text-[9px] font-extrabold uppercase tracking-widest rounded-lg transition-all duration-300 ${config.campaignType === 'newsletter' ? 'bg-white shadow-sm text-slate-950' : 'text-slate-400'}`}>Single</button>
                              <button onClick={() => setConfig({...config, campaignType: 'drip_sequence'})} className={`flex-1 py-2 text-[9px] font-extrabold uppercase tracking-widest rounded-lg transition-all duration-300 ${config.campaignType === 'drip_sequence' ? 'bg-white shadow-sm text-slate-950' : 'text-slate-400'}`}>Sequence</button>
                            </div>
                          </div>
                        </div>
                        <div className="mt-8">
                          <button onClick={handleGenerate} disabled={isGenerating} className={`w-full py-4 px-6 rounded-xl text-white text-xs font-bold shadow-button flex items-center justify-center gap-2 transition-all duration-300 ${isGenerating ? 'opacity-50 cursor-not-allowed' : 'hover:scale-[1.02] active:scale-95'}`} style={{ backgroundColor: brandColor }}>
                            {isGenerating ? <><LoaderIcon className="w-4 h-4 animate-spin" /> ...</> : <><RocketIcon className="w-4 h-4" /> Execute Engine</>}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-8">
                      {!generatedCampaign && !isGenerating && (
                        <div className="h-full min-h-[400px] bg-white rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center p-10 transition-colors hover:border-slate-300">
                          <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4"><LayoutIcon className="w-6 h-6 text-slate-200" /></div>
                          <h4 className="text-lg font-extrabold text-slate-900 tracking-tight">Ready for Generation</h4>
                          <p className="text-xs text-slate-400 mt-1 font-medium max-w-xs">Define parameters to see AI output in this lab area.</p>
                        </div>
                      )}

                      {isGenerating && (
                        <div className="h-full min-h-[400px] bg-white rounded-2xl shadow-modern border border-slate-50 flex flex-col items-center justify-center p-10">
                          <div className="relative"><div className="w-20 h-20 border-8 border-slate-100 rounded-full animate-spin" style={{ borderTopColor: brandColor }}></div><div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"><ZapIcon className="w-6 h-6 animate-pulse" style={{ color: brandColor }} /></div></div>
                          <div className="mt-6 text-center space-y-1"><p className="text-base font-extrabold text-slate-900 tracking-tight">Writing Copy...</p><p className="text-xs text-slate-400 font-medium">Drafting localized outreach for {location}.</p></div>
                        </div>
                      )}

                      {generatedCampaign && !isGenerating && (
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-elevated overflow-hidden flex flex-col h-full animate-fade-in-scale">
                          <div className="bg-slate-50/50 border-b border-slate-100 px-4 flex items-center justify-between">
                            <div className="flex gap-2 p-2 overflow-x-auto no-scrollbar">
                              {generatedCampaign.emails.map((_, index) => (
                                <button key={index} onClick={() => setActiveEmailIndex(index)} className={`px-4 py-1.5 text-[9px] font-extrabold uppercase tracking-widest rounded-lg transition-all duration-300 ${activeEmailIndex === index ? 'bg-white shadow-sm ring-1 ring-slate-100' : 'text-slate-400 hover:text-slate-600'}`} style={{ color: activeEmailIndex === index ? brandColor : undefined }}>{generatedCampaign.type === 'drip_sequence' ? `Stage ${index + 1}` : 'Newsletter'}</button>
                              ))}
                            </div>
                            <div className="flex items-center gap-2">
                                <button onClick={() => { const email = generatedCampaign.emails[activeEmailIndex]; navigator.clipboard.writeText(`Subject: ${email.subject}\nPreheader: ${email.preheader}\n\n${editorRef.current?.innerHTML || ''}`); alert("Copied!"); }} className="p-1.5 text-slate-400 hover:text-slate-900 transition-colors" title="Copy HTML"><CopyIcon className="w-4 h-4" /></button>
                                <button onClick={() => onSaveCampaign(generatedCampaign, config.topic || "Draft Outreach")} className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-widest px-4 py-1.5 text-white rounded-lg shadow-button hover:scale-[1.02] active:scale-95 transition-all" style={{ backgroundColor: brandColor }}><SaveIcon className="w-3.5 h-3.5" /> Save</button>
                            </div>
                          </div>

                          <div className="flex-1 flex flex-col min-h-[400px]">
                            <div className="p-6 border-b border-slate-50 space-y-4 bg-white">
                              <div>
                                <CharCounter current={generatedCampaign.emails[activeEmailIndex].subject.length} recommended={60} label="Subject Line" />
                                <input type="text" className="w-full font-extrabold text-slate-900 placeholder:text-slate-200 border-none p-0 focus:ring-0 text-xl outline-none tracking-tight leading-tight" value={generatedCampaign.emails[activeEmailIndex].subject} onChange={(e) => updateGeneratedEmail('subject', e.target.value)} />
                              </div>
                              <div>
                                <CharCounter current={generatedCampaign.emails[activeEmailIndex].preheader.length} recommended={140} label="Preheader" />
                                <input type="text" className="w-full text-slate-500 font-medium placeholder:text-slate-200 border-none p-0 focus:ring-0 outline-none text-xs" value={generatedCampaign.emails[activeEmailIndex].preheader} onChange={(e) => updateGeneratedEmail('preheader', e.target.value)} />
                              </div>
                            </div>
                            <div className="flex-1 flex flex-col bg-white relative h-full">
                              <RichTextToolbar onCommand={handleCommand} activeFormats={activeFormats} />
                              <div className="flex-1 p-6 overflow-y-auto outline-none prose prose-slate prose-sm max-w-none prose-p:leading-relaxed prose-headings:font-extrabold cursor-text h-full" contentEditable ref={editorRef} dangerouslySetInnerHTML={{ __html: generatedCampaign.emails[activeEmailIndex].body }} onInput={(e) => updateGeneratedEmail('body', e.currentTarget.innerHTML)} onKeyUp={checkFormats} onMouseUp={checkFormats} />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
            </div>
          </div>
      </div>
    </div>
  );
};

// --- App Root Component ---

const App = () => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [currentView, setCurrentView] = useState('landing');
  const [industry, setIndustry] = useState<Industry>(Industry.GENERAL_CONTRACTOR);
  const [companyName, setCompanyName] = useState('BuildMaster Pro');
  const [location, setLocation] = useState('Austin, TX');
  const [brandColor, setBrandColor] = useState('#2563eb');
  const [savedCampaigns, setSavedCampaigns] = useState<SavedCampaign[]>([]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setIsAuthReady(true);
      
      if (firebaseUser) {
        // Test connection to Firestore
        try {
          await getDocFromServer(doc(db, 'test', 'connection'));
        } catch (error) {
          if(error instanceof Error && error.message.includes('the client is offline')) {
            console.error("Please check your Firebase configuration.");
          }
        }

        // Load or initialize user profile
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (userDoc.exists()) {
          const data = userDoc.data();
          if (data.companyName) setCompanyName(data.companyName);
          if (data.industry) setIndustry(data.industry as Industry);
          if (data.location) setLocation(data.location);
          if (data.brandColor) setBrandColor(data.brandColor);
        } else {
          // Initialize profile
          await setDoc(userDocRef, {
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
            companyName,
            industry,
            location,
            brandColor,
            createdAt: serverTimestamp()
          }).catch(e => handleFirestoreError(e, OperationType.CREATE, `users/${firebaseUser.uid}`));
        }
        
        if (currentView === 'landing' || currentView === 'login') {
          setCurrentView('marketing');
        }
      } else {
        if (currentView !== 'landing') {
          setCurrentView('landing');
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Sync Campaigns
  useEffect(() => {
    if (!user) {
      setSavedCampaigns([]);
      return;
    }

    const q = query(collection(db, 'campaigns'), where('uid', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const campaigns = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as SavedCampaign[];
      setSavedCampaigns(campaigns.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'campaigns');
    });

    return () => unsubscribe();
  }, [user]);

  const handleSaveCampaign = async (campaign: GeneratedCampaign, title: string) => {
    if (!user) return;
    const id = Math.random().toString(36).substring(2, 11);
    const newSaved: SavedCampaign = {
      ...campaign,
      id,
      uid: user.uid,
      title,
      industry,
      createdAt: new Date().toISOString(),
      status: 'draft'
    };

    try {
      await setDoc(doc(db, 'campaigns', id), newSaved);
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, `campaigns/${id}`);
    }
  };

  const handleDeleteSaved = async (id: string) => {
    if (!user) return;
    if (confirm("Delete permanently?")) {
      try {
        await deleteDoc(doc(db, 'campaigns', id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `campaigns/${id}`);
      }
    }
  };

  const handleScheduleSaved = async (id: string, date: string) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'campaigns', id), {
        scheduledAt: date,
        status: 'scheduled'
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `campaigns/${id}`);
    }
  };

  const handleUpdateSettings = async (data: any) => {
    if (!user) return;
    
    // Optimistic update
    if (data.companyName !== undefined) setCompanyName(data.companyName);
    if (data.industry !== undefined) setIndustry(data.industry);
    if (data.location !== undefined) setLocation(data.location);
    if (data.brandColor !== undefined) setBrandColor(data.brandColor);

    try {
      await updateDoc(doc(db, 'users', user.uid), data);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <LoaderIcon className="w-10 h-10 animate-spin text-slate-200" />
      </div>
    );
  }

  if (currentView === 'landing') {
    return (
      <ErrorBoundary>
        <LandingPage onLaunch={() => user ? setCurrentView('marketing') : setCurrentView('login')} brandColor={brandColor} />
      </ErrorBoundary>
    );
  }

  if (currentView === 'login') {
    return (
      <ErrorBoundary>
        <Login brandColor={brandColor} />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 flex">
        <aside className="w-72 bg-white border-r border-slate-100 hidden xl:flex flex-col sticky top-0 h-screen">
          <div className="p-8">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl shadow-modern" style={{ backgroundColor: brandColor }}><BriefcaseIcon className="w-6 h-6 text-white" /></div>
              <div><h2 className="text-lg font-black text-slate-900 tracking-tighter">TradeStack</h2><p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Growth Engine</p></div>
            </div>
          </div>
          <nav className="flex-1 px-4 space-y-2">
            {FEATURES_LIST.map((feature) => (
              <button key={feature.id} onClick={() => setCurrentView(feature.id)} className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 ${currentView === feature.id ? 'bg-slate-900 text-white shadow-modern translate-x-1' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}>
                <feature.icon className={`w-5 h-5 ${currentView === feature.id ? 'text-white' : 'text-slate-300'}`} />
                <div className="text-left"><p className="text-xs font-bold">{feature.title}</p><p className="text-[9px] font-medium opacity-60">{feature.description}</p></div>
              </button>
            ))}
          </nav>
          <div className="p-6 mt-auto">
            <div className="p-5 rounded-3xl bg-slate-50 border border-slate-100 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white shadow-sm border border-slate-100 flex items-center justify-center overflow-hidden">
                  {user?.photoURL ? (
                    <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <UsersIcon className="w-5 h-5 text-slate-300" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-black text-slate-900 truncate">{user?.displayName || companyName}</div>
                  <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest truncate">{industry}</div>
                </div>
              </div>
              <button 
                onClick={handleLogout}
                className="w-full py-2.5 rounded-xl bg-white border border-slate-200 text-[10px] font-extrabold text-slate-500 uppercase tracking-widest hover:bg-slate-100 transition-all"
              >
                Sign Out
              </button>
            </div>
          </div>
        </aside>
        <main className="flex-1 min-w-0">
          <div className="xl:hidden bg-white border-b border-slate-100 p-3 flex items-center justify-between sticky top-0 z-50">
            <div className="flex items-center gap-2"><BriefcaseIcon className="w-5 h-5" style={{ color: brandColor }} /><span className="font-black text-slate-900 tracking-tighter">TradeStack</span></div>
            <div className="flex gap-1">{FEATURES_LIST.map((feature) => (<button key={feature.id} onClick={() => setCurrentView(feature.id)} className={`p-1.5 rounded-lg transition-all ${currentView === feature.id ? 'bg-slate-100' : ''}`} title={feature.title}><feature.icon className="w-4 h-4" style={{ color: currentView === feature.id ? brandColor : '#cbd5e1' }} /></button>))}</div>
          </div>
          <div className="max-w-6xl mx-auto p-4 md:p-6 lg:p-8">
            <Workspace currentView={currentView} industry={industry} companyName={companyName} location={location} brandColor={brandColor} onEditProfile={() => setCurrentView('admin')} onSaveCampaign={handleSaveCampaign} savedCampaigns={savedCampaigns} onDeleteSaved={handleDeleteSaved} onScheduleSaved={handleScheduleSaved} onUpdateSettings={handleUpdateSettings} />
          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
};

export default App;
