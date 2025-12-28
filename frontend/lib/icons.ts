/**
 * EduMate AI - Icon Mapping
 * Professional Lucide React icons (no emojis)
 */

import {
    MessageSquare,
    FileText,
    BookOpen,
    Lightbulb,
    FileEdit,
    Clock,
    Archive,
    Trash2,
    Copy,
    Download,
    ArrowLeft,
    ArrowRight,
    ChevronDown,
    ChevronUp,
    ChevronLeft,
    ChevronRight,
    X,
    Check,
    AlertCircle,
    Info,
    CheckCircle,
    XCircle,
    Loader,
    RefreshCw,
    Plus,
    Minus,
    Edit2,
    Save,
    Upload,
    Search,
    Filter,
    Menu,
    Settings,
    User,
    LogOut,
    Home,
    Zap,
    BarChart3,
    Hash,
    Target,
    Award,
} from 'lucide-react';

// Mode Icons
export const modeIcons = {
    general_chat: MessageSquare,
    quiz_generator: FileText,
    summarizer: BookOpen,
    explainer: Lightbulb,
    paraphraser: FileEdit,
};

// UI Icons
export const uiIcons = {
    // Navigation
    back: ArrowLeft,
    forward: ArrowRight,
    chevronDown: ChevronDown,
    chevronUp: ChevronUp,
    chevronLeft: ChevronLeft,
    chevronRight: ChevronRight,
    close: X,
    menu: Menu,
    home: Home,

    // Actions
    copy: Copy,
    download: Download,
    upload: Upload,
    delete: Trash2,
    edit: Edit2,
    save: Save,
    refresh: RefreshCw,
    search: Search,
    filter: Filter,
    plus: Plus,
    minus: Minus,

    // Status
    check: Check,
    info: Info,
    warning: AlertCircle,
    error: XCircle,
    success: CheckCircle,
    loading: Loader,

    // Misc
    clock: Clock,
    archive: Archive,
    settings: Settings,
    user: User,
    logout: LogOut,
    zap: Zap,
    chart: BarChart3,
    hash: Hash,
    target: Target,
    award: Award,
};

// Icon sizes
export const iconSizes = {
    xs: 12,
    sm: 16,
    md: 20,
    lg: 24,
    xl: 32,
};

export default {
    modeIcons,
    uiIcons,
    iconSizes,
};
