import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Filter,
  Lightbulb,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  TrendingDown,
  Users,
  XCircle,
} from 'lucide-react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import axiosClient from '../../api/axiosClient';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const SENTIMENT_COLORS = {
  positive: '#10b981',
  neutral: '#f59e0b',
  negative: '#ef4444',
};

const SENTIMENT_LABELS = {
  positive: 'Tích cực',
  neutral: 'Trung tính',
  negative: 'Tiêu cực',
};

const TOPIC_IMPROVEMENT_ACTIONS = {
  content: [
    'Rà soát lại đề cương, cập nhật kiến thức mới và cân đối khối lượng nội dung theo số tín chỉ.',
    'Sắp xếp trình tự các chương hợp lý hơn và bổ sung ví dụ thực tế gắn với chuyên ngành.',
  ],
  teaching: [
    'Điều chỉnh tốc độ giảng bài, tăng cường giải đáp thắc mắc và tương tác trực tiếp trên lớp.',
    'Kết hợp thêm tình huống minh họa trực quan để sinh viên dễ tiếp thu các khái niệm khó.',
  ],
  material: [
    'Cập nhật slide bài giảng, bổ sung tài liệu hướng dẫn chi tiết và ví dụ minh họa.',
    'Cung cấp thêm giáo trình tham khảo và học liệu số phục vụ sinh viên tự học.',
  ],
  assignment: [
    'Phân chia bài tập theo mức độ từ cơ bản đến nâng cao để phù hợp với năng lực chung.',
    'Làm rõ yêu cầu đề bài, tiêu chí chấm và bổ sung hướng dẫn thực hiện cho bài tập lớn.',
  ],
  practice: [
    'Tăng thời lượng hướng dẫn thực hành trực tiếp và kiểm tra điều kiện thiết bị phòng lab.',
    'Chuẩn hóa tài liệu hướng dẫn lab từng bước kèm bài tập mẫu trước mỗi buổi thực hành.',
  ],
  assessment: [
    'Công bố rõ ma trận đề, tiêu chí chấm điểm và tăng cường ôn tập trước kỳ kiểm tra.',
    'Đảm bảo nội dung kiểm tra – đánh giá bám sát mục tiêu học phần và nội dung đã giảng.',
  ],
  other: [
    'Đọc trực tiếp các nhận xét tiêu biểu bên dưới để xác định vấn đề phát sinh ngoài chuyên môn.',
  ],
};

const DEFAULT_RULES = {
  strengthMinScore: 4.0,
  goodMinScore: 3.5,
  watchMinScore: 3.0,
  maxNegativeForStrength: 25,
  highNegativeAlert: 30,
  minMentions: 3,
};

const RULES_STORAGE_KEY = 'nlp_analysis_eval_rules_v1';
const PAGE_SIZE = 20;

function getList(response) {
  return Array.isArray(response) ? response : Array.isArray(response?.data) ? response.data : [];
}

function formatPercent(value) {
  return `${Number(value || 0).toFixed(1)}%`;
}

function formatScore(value) {
  if (value === null || value === undefined) return '—';
  return Number(value).toFixed(2);
}

function getSentimentColor(code) {
  return SENTIMENT_COLORS[code] || '#94a3b8';
}

function loadSavedRules() {
  try {
    const raw = window.localStorage.getItem(RULES_STORAGE_KEY);
    if (!raw) return DEFAULT_RULES;
    return { ...DEFAULT_RULES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_RULES;
  }
}

function evaluateAspect(aspect, rules) {
  const score = aspect.average_score;
  const negPct = Number(aspect.negative_percentage || 0);
  const posPct = Number(aspect.positive_percentage || 0);
  const hasScore = score !== null && score !== undefined;
  const hasEnoughMentions = (aspect.total_mentions || 0) >= rules.minMentions;

  if (hasScore) {
    if (score >= rules.strengthMinScore && (!hasEnoughMentions || negPct <= rules.maxNegativeForStrength)) {
      return {
        status: 'strength',
        label: 'Điểm mạnh',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        barClass: 'bg-emerald-500',
      };
    }
    if (score >= rules.goodMinScore && (!hasEnoughMentions || negPct < rules.highNegativeAlert)) {
      return {
        status: 'good',
        label: 'Khá tốt',
        badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
        barClass: 'bg-blue-600',
      };
    }
    if (score >= rules.watchMinScore && (!hasEnoughMentions || negPct < rules.highNegativeAlert)) {
      return {
        status: 'watch',
        label: 'Cần theo dõi',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
        barClass: 'bg-amber-500',
      };
    }
    return {
      status: 'improve',
      label: 'Cần cải thiện',
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
      barClass: 'bg-rose-500',
    };
  }

  // Trường hợp chưa có câu hỏi thang điểm gắn với chủ đề này: đánh giá theo cảm xúc NLP
  if (hasEnoughMentions && negPct >= rules.highNegativeAlert) {
    return {
      status: 'improve',
      label: 'Cần cải thiện',
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
      barClass: 'bg-rose-500',
    };
  }
  if (hasEnoughMentions && posPct >= 60 && negPct <= rules.maxNegativeForStrength) {
    return {
      status: 'strength',
      label: 'Điểm mạnh',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      barClass: 'bg-emerald-500',
    };
  }
  return {
    status: 'neutral',
    label: 'Chưa đủ dữ liệu',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    barClass: 'bg-slate-400',
  };
}

function getOverallBadge(averageRating, negativeRate, rules) {
  if (averageRating === null || averageRating === undefined) {
    if (negativeRate >= rules.highNegativeAlert) {
      return { label: 'Cần lưu ý', className: 'bg-rose-100 text-rose-800 border-rose-200' };
    }
    return { label: 'Đang tổng hợp', className: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
  if (averageRating >= rules.strengthMinScore && negativeRate <= rules.maxNegativeForStrength) {
    return { label: 'Đánh giá tốt', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
  }
  if (averageRating >= rules.goodMinScore) {
    return { label: 'Khá tốt', className: 'bg-blue-100 text-blue-800 border-blue-200' };
  }
  if (averageRating >= rules.watchMinScore) {
    return { label: 'Cần theo dõi', className: 'bg-amber-100 text-amber-800 border-amber-200' };
  }
  return { label: 'Cần ưu tiên cải thiện', className: 'bg-rose-100 text-rose-800 border-rose-200' };
}

function ConfidenceBar({ value }) {
  if (value === null || value === undefined) {
    return <span className="text-xs text-slate-400">Chưa có</span>;
  }
  const percentage = Math.max(0, Math.min(100, Number(value) * 100));
  return (
    <div className="flex min-w-24 items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-blue-600" style={{ width: `${percentage}%` }} />
      </div>
      <span className="w-10 text-right text-[11px] font-semibold text-slate-600">
        {percentage.toFixed(0)}%
      </span>
    </div>
  );
}

function Panel({ title, subtitle, icon: Icon, rightSlot, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {Icon && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-800">
              <Icon size={18} />
            </span>
          )}
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-1 text-xs leading-5 text-slate-500">{subtitle}</p>}
          </div>
        </div>
        {rightSlot}
      </div>
      {children}
    </section>
  );
}

export default function NlpAnalysisPage() {
  const [terms, setTerms] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [selectedTermId, setSelectedTermId] = useState('');
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [selectedFacultyId, setSelectedFacultyId] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedLecturerId, setSelectedLecturerId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');

  const [analytics, setAnalytics] = useState(null);
  const [feedback, setFeedback] = useState({ total: 0, items: [] });
  const [sentimentFilter, setSentimentFilter] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [feedbackSearch, setFeedbackSearch] = useState('');
  const [feedbackPage, setFeedbackPage] = useState(0);

  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [showRuleConfig, setShowRuleConfig] = useState(false);
  const [rules, setRules] = useState(loadSavedRules);

  const feedbackRef = useRef(null);
  const detailRef = useRef(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(rules));
    } catch {
      // Ignore storage errors
    }
  }, [rules]);

  const campaignsForTerm = useMemo(
    () => campaigns.filter((campaign) => String(campaign.term_id) === String(selectedTermId)),
    [campaigns, selectedTermId]
  );

  const selectedCampaign = useMemo(
    () => campaigns.find((campaign) => String(campaign.campaign_id) === String(selectedCampaignId)),
    [campaigns, selectedCampaignId]
  );

  const selectedTerm = useMemo(
    () => terms.find((term) => String(term.term_id) === String(selectedTermId)),
    [terms, selectedTermId]
  );

  useEffect(() => {
    let active = true;
    const loadFilters = async () => {
      setLoadingOptions(true);
      setError('');
      try {
        const [termsResponse, campaignsResponse] = await Promise.all([
          axiosClient.get('/admin/academic-terms/?limit=500'),
          axiosClient.get('/admin/survey-campaigns/?limit=500'),
        ]);
        if (!active) return;
        const nextTerms = getList(termsResponse);
        const nextCampaigns = getList(campaignsResponse);
        setTerms(nextTerms);
        setCampaigns(nextCampaigns);
        if (nextCampaigns.length > 0) {
          const firstCampaign = nextCampaigns[0];
          setSelectedTermId(String(firstCampaign.term_id));
          setSelectedCampaignId(String(firstCampaign.campaign_id));
        }
      } catch (requestError) {
        if (active) {
          console.error('Không thể tải bộ lọc phân tích NLP:', requestError);
          setError(requestError.response?.data?.detail || 'Không thể tải học kỳ và đợt khảo sát.');
        }
      } finally {
        if (active) setLoadingOptions(false);
      }
    };
    loadFilters();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCampaignId) return undefined;

    let active = true;
    const timer = window.setTimeout(() => {
      setLoadingAnalytics(true);
      setError('');
      const params = { campaign_id: Number(selectedCampaignId) };
      if (selectedFacultyId) params.faculty_id = Number(selectedFacultyId);
      if (selectedCourseId) params.course_id = Number(selectedCourseId);
      if (selectedLecturerId) params.lecturer_id = Number(selectedLecturerId);
      if (selectedSectionId) params.section_id = Number(selectedSectionId);

      axiosClient
        .get('/admin/nlp/analytics', { params })
        .then((response) => {
          if (!active) return;
          setAnalytics(response);
        })
        .catch((requestError) => {
          if (!active) return;
          console.error('Không thể tải thống kê NLP:', requestError);
          setError(requestError.response?.data?.detail || 'Không thể tải dữ liệu phân tích.');
          setAnalytics(null);
        })
        .finally(() => {
          if (active) setLoadingAnalytics(false);
        });
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    selectedCampaignId,
    selectedFacultyId,
    selectedCourseId,
    selectedLecturerId,
    selectedSectionId,
    refreshKey,
  ]);

  useEffect(() => {
    if (!selectedCampaignId) return undefined;

    let active = true;
    const timer = window.setTimeout(() => {
      setLoadingFeedback(true);
      const params = {
        campaign_id: Number(selectedCampaignId),
        skip: feedbackPage * PAGE_SIZE,
        limit: PAGE_SIZE,
      };
      if (selectedFacultyId) params.faculty_id = Number(selectedFacultyId);
      if (selectedCourseId) params.course_id = Number(selectedCourseId);
      if (selectedLecturerId) params.lecturer_id = Number(selectedLecturerId);
      if (selectedSectionId) params.section_id = Number(selectedSectionId);
      if (sentimentFilter) params.sentiment = sentimentFilter;
      if (topicFilter) params.topic = topicFilter;
      if (feedbackSearch.trim()) params.search = feedbackSearch.trim();

      axiosClient
        .get('/admin/nlp/feedback-search', { params })
        .then((response) => {
          if (active) setFeedback(response);
        })
        .catch((requestError) => {
          if (!active) return;
          console.error('Không thể tải danh sách nhận xét:', requestError);
          setError(requestError.response?.data?.detail || 'Không thể tải danh sách nhận xét.');
          setFeedback({ total: 0, items: [] });
        })
        .finally(() => {
          if (active) setLoadingFeedback(false);
        });
    }, feedbackSearch.trim() ? 300 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    selectedCampaignId,
    selectedFacultyId,
    selectedCourseId,
    selectedLecturerId,
    selectedSectionId,
    sentimentFilter,
    topicFilter,
    feedbackSearch,
    feedbackPage,
    refreshKey,
  ]);

  // Cascading filter options derived from analytics.section_options
  const sectionOptions = analytics?.section_options || [];
  const facultyOptions = analytics?.faculties || [];

  const filteredCourseOptions = useMemo(() => {
    const map = new Map();
    sectionOptions.forEach((sec) => {
      if (selectedFacultyId && String(sec.faculty_id) !== selectedFacultyId) return;
      if (!map.has(sec.course_id)) {
        map.set(sec.course_id, {
          course_id: sec.course_id,
          course_code: sec.course_code,
          course_name: sec.course_name,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.course_name.localeCompare(b.course_name, 'vi'));
  }, [sectionOptions, selectedFacultyId]);

  const filteredLecturerOptions = useMemo(() => {
    const map = new Map();
    sectionOptions.forEach((sec) => {
      if (selectedFacultyId && String(sec.faculty_id) !== selectedFacultyId) return;
      if (selectedCourseId && String(sec.course_id) !== selectedCourseId) return;
      if (!map.has(sec.lecturer_id)) {
        map.set(sec.lecturer_id, {
          lecturer_id: sec.lecturer_id,
          lecturer_name: sec.lecturer_name,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.lecturer_name.localeCompare(b.lecturer_name, 'vi'));
  }, [sectionOptions, selectedFacultyId, selectedCourseId]);

  const filteredSectionDropdownOptions = useMemo(() => {
    return sectionOptions.filter((sec) => {
      if (selectedFacultyId && String(sec.faculty_id) !== selectedFacultyId) return false;
      if (selectedCourseId && String(sec.course_id) !== selectedCourseId) return false;
      if (selectedLecturerId && String(sec.lecturer_id) !== selectedLecturerId) return false;
      return true;
    });
  }, [sectionOptions, selectedFacultyId, selectedCourseId, selectedLecturerId]);

  const activeSectionMeta = useMemo(() => {
    if (selectedSectionId) {
      return sectionOptions.find((sec) => String(sec.section_id) === selectedSectionId) || null;
    }
    if (selectedCourseId && selectedLecturerId && filteredSectionDropdownOptions.length === 1) {
      return filteredSectionDropdownOptions[0];
    }
    return null;
  }, [selectedSectionId, selectedCourseId, selectedLecturerId, sectionOptions, filteredSectionDropdownOptions]);

  const handleTermChange = (termId) => {
    setSelectedTermId(termId);
    const nextCampaign = campaigns.find((campaign) => String(campaign.term_id) === termId);
    setSelectedCampaignId(nextCampaign ? String(nextCampaign.campaign_id) : '');
    setSelectedFacultyId('');
    setSelectedCourseId('');
    setSelectedLecturerId('');
    setSelectedSectionId('');
    setFeedbackPage(0);
  };

  const handleCampaignChange = (campaignId) => {
    setSelectedCampaignId(campaignId);
    setSelectedFacultyId('');
    setSelectedCourseId('');
    setSelectedLecturerId('');
    setSelectedSectionId('');
    setFeedbackPage(0);
  };

  const handleFacultyChange = (facultyId) => {
    setSelectedFacultyId(facultyId);
    setSelectedCourseId('');
    setSelectedLecturerId('');
    setSelectedSectionId('');
    setFeedbackPage(0);
  };

  const handleCourseChange = (courseId) => {
    setSelectedCourseId(courseId);
    setSelectedLecturerId('');
    setSelectedSectionId('');
    setFeedbackPage(0);
  };

  const handleLecturerChange = (lecturerId) => {
    setSelectedLecturerId(lecturerId);
    setSelectedSectionId('');
    setFeedbackPage(0);
  };

  const handleSectionChange = (sectionId) => {
    setSelectedSectionId(sectionId);
    if (sectionId) {
      const matched = sectionOptions.find((s) => String(s.section_id) === sectionId);
      if (matched) {
        setSelectedCourseId(String(matched.course_id));
        setSelectedLecturerId(String(matched.lecturer_id));
        if (matched.faculty_id) setSelectedFacultyId(String(matched.faculty_id));
      }
    }
    setFeedbackPage(0);
  };

  const resetScopeFilters = () => {
    setSelectedFacultyId('');
    setSelectedCourseId('');
    setSelectedLecturerId('');
    setSelectedSectionId('');
    setFeedbackPage(0);
  };

  const handleRunAnalysis = async () => {
    if (!selectedCampaignId) return;
    setAnalyzing(true);
    setNotice('');
    setError('');
    try {
      const result = await axiosClient.post(`/admin/nlp/batch-analyze/${selectedCampaignId}`);
      setNotice(
        `Đã phân tích ${result.successfully_processed} phản hồi mới trên ${result.total_unprocessed} phản hồi đang chờ.`
      );
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      console.error('Không thể chạy phân tích NLP:', requestError);
      setError(requestError.response?.data?.detail || 'Không thể chạy phân tích NLP.');
    } finally {
      setAnalyzing(false);
    }
  };

  const sentimentDetails = analytics?.sentiment_details || [];
  const topicDetails = analytics?.topic_details || [];
  const aspectRatings = analytics?.aspect_ratings || [];

  const positiveItem = sentimentDetails.find((item) => item.sentiment_code === 'positive');
  const neutralItem = sentimentDetails.find((item) => item.sentiment_code === 'neutral');
  const negativeItem = sentimentDetails.find((item) => item.sentiment_code === 'negative');
  const positiveRate = positiveItem?.percentage || 0;
  const negativeRate = negativeItem?.percentage || 0;

  // Rule-based evaluation per aspect
  const evaluatedAspects = useMemo(
    () =>
      aspectRatings.map((aspect) => ({
        ...aspect,
        evaluation: evaluateAspect(aspect, rules),
      })),
    [aspectRatings, rules]
  );

  const synthesis = useMemo(() => {
    const strengths = [];
    const weaknesses = [];
    const suggestions = [];

    evaluatedAspects.forEach((aspect) => {
      const ev = aspect.evaluation;
      const scoreText =
        aspect.average_score !== null && aspect.average_score !== undefined
          ? `${formatScore(aspect.average_score)}/5`
          : null;

      if (ev.status === 'strength') {
        strengths.push(
          scoreText
            ? `${aspect.topic_name} đạt điểm cao (${scoreText}, ${formatPercent(aspect.positive_percentage)} phản hồi tích cực).`
            : `${aspect.topic_name} nhận được nhiều phản hồi tích cực (${formatPercent(aspect.positive_percentage)}).`
        );
      } else if (ev.status === 'improve' || ev.status === 'watch') {
        const isPriority = ev.status === 'improve';
        const reasonParts = [];
        if (scoreText) reasonParts.push(`điểm ${scoreText}`);
        if (aspect.total_mentions >= rules.minMentions) {
          reasonParts.push(`${formatPercent(aspect.negative_percentage)} phản hồi tiêu cực (${aspect.negative_count}/${aspect.total_mentions})`);
        }
        weaknesses.push({
          topic_code: aspect.topic_code,
          topic_name: aspect.topic_name,
          isPriority,
          text: `${aspect.topic_name} ${isPriority ? 'cần ưu tiên cải thiện' : 'cần theo dõi'} (${reasonParts.join(', ')}).`,
        });

        const actions = TOPIC_IMPROVEMENT_ACTIONS[aspect.topic_code] || TOPIC_IMPROVEMENT_ACTIONS.other;
        actions.forEach((action) => {
          if (!suggestions.includes(action)) suggestions.push(action);
        });
      }
    });

    return { strengths, weaknesses, suggestions };
  }, [evaluatedAspects, rules]);

  // Charts
  const doughnutData = {
    labels: sentimentDetails.map((item) => SENTIMENT_LABELS[item.sentiment_code] || item.sentiment_name),
    datasets: [
      {
        data: sentimentDetails.map((item) => item.count),
        backgroundColor: sentimentDetails.map((item) => getSentimentColor(item.sentiment_code)),
        borderColor: '#ffffff',
        borderWidth: 3,
      },
    ],
  };
  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '66%',
    plugins: {
      legend: { position: 'bottom', labels: { usePointStyle: true, padding: 18 } },
      tooltip: {
        callbacks: {
          label(context) {
            const item = sentimentDetails[context.dataIndex];
            return ` ${context.label}: ${item?.count || 0} (${formatPercent(item?.percentage)})`;
          },
        },
      },
    },
  };

  const topicBarData = {
    labels: topicDetails.map((item) => item.topic_name),
    datasets: [
      {
        label: 'Lượt đề cập',
        data: topicDetails.map((item) => item.count),
        backgroundColor: '#3159a6',
        borderRadius: 7,
        maxBarThickness: 26,
      },
    ],
  };
  const topicBarOptions = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label(context) {
            const item = topicDetails[context.dataIndex];
            return ` ${item?.count || 0} lượt (${formatPercent(item?.percentage)})`;
          },
        },
      },
    },
    scales: {
      x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#eef2f7' } },
      y: { grid: { display: false } },
    },
  };

  const topicSentiments = analytics?.topic_sentiments || [];
  const stackedTopicData = {
    labels: topicSentiments.map((t) => t.topic_name),
    datasets: [
      {
        label: 'Tích cực',
        data: topicSentiments.map(
          (t) => t.details.find((d) => d.sentiment_code === 'positive')?.count || 0
        ),
        backgroundColor: SENTIMENT_COLORS.positive,
        borderRadius: 4,
        maxBarThickness: 24,
      },
      {
        label: 'Trung tính',
        data: topicSentiments.map(
          (t) => t.details.find((d) => d.sentiment_code === 'neutral')?.count || 0
        ),
        backgroundColor: SENTIMENT_COLORS.neutral,
        borderRadius: 4,
        maxBarThickness: 24,
      },
      {
        label: 'Tiêu cực',
        data: topicSentiments.map(
          (t) => t.details.find((d) => d.sentiment_code === 'negative')?.count || 0
        ),
        backgroundColor: SENTIMENT_COLORS.negative,
        borderRadius: 4,
        maxBarThickness: 24,
      },
    ],
  };
  const stackedTopicOptions = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { usePointStyle: true, padding: 14 } },
      tooltip: {
        callbacks: {
          label(context) {
            const topic = topicSentiments[context.dataIndex];
            const total = topic?.total_mentions || 0;
            const val = context.raw || 0;
            const pct = total ? ((val / total) * 100).toFixed(1) : '0.0';
            return ` ${context.dataset.label}: ${val} lượt (${pct}%)`;
          },
        },
      },
    },
    scales: {
      x: { stacked: true, beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#eef2f7' } },
      y: { stacked: true, grid: { display: false } },
    },
  };

  const isDetailLevel = Boolean(selectedCourseId || selectedLecturerId || selectedSectionId);
  const overallBadge = getOverallBadge(analytics?.average_rating, negativeRate, rules);
  const currentPageCount = feedback.items?.length || 0;
  const pageCount = Math.max(1, Math.ceil((feedback.total || 0) / PAGE_SIZE));

  const displayedSections = analytics?.course_sections || [];

  const detailHeaderTitle = activeSectionMeta
    ? `${activeSectionMeta.course_name}`
    : selectedCourseId
    ? filteredCourseOptions.find((c) => String(c.course_id) === selectedCourseId)?.course_name || 'Học phần đã chọn'
    : selectedLecturerId
    ? filteredLecturerOptions.find((l) => String(l.lecturer_id) === selectedLecturerId)?.lecturer_name || 'Giảng viên đã chọn'
    : 'Tổng hợp đánh giá toàn phạm vi';

  const detailHeaderMeta = activeSectionMeta
    ? `Mã HP: ${activeSectionMeta.course_code} · Lớp HP: ${activeSectionMeta.section_code} · Giảng viên: ${activeSectionMeta.lecturer_name}`
    : [
        selectedTerm ? `${selectedTerm.term_name} (${selectedTerm.academic_year})` : null,
        selectedFacultyId
          ? facultyOptions.find((f) => String(f.faculty_id) === selectedFacultyId)?.faculty_name
          : null,
      ]
        .filter(Boolean)
        .join(' · ');

  return (
    <div className="space-y-6 pb-10">
      {/* HEADER */}
      <header className="overflow-hidden rounded-2xl bg-gradient-to-r from-[#002060] via-[#083082] to-[#0b3d9f] p-6 text-white shadow-lg">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
              <BrainCircuit size={25} className="text-amber-300" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                  Phân tích & Đánh giá phản hồi khảo sát
                </h1>
                <span className="rounded-full bg-amber-300/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-amber-200">
                  PhoBERT • Định lượng & Định tính
                </span>
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100">
                Kết hợp điểm đánh giá định lượng và phân tích cảm xúc – chủ đề PhoBERT theo từng học kỳ, khoa, học phần, giảng viên và lớp học phần.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowRuleConfig((prev) => !prev)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white ring-1 ring-white/20 transition hover:bg-white/20"
            >
              <SlidersHorizontal size={15} />
              Ngưỡng đánh giá
            </button>
            <button
              type="button"
              onClick={handleRunAnalysis}
              disabled={!selectedCampaignId || analyzing || loadingAnalytics}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={15} className={analyzing ? 'animate-spin' : ''} />
              {analyzing ? 'Đang phân tích PhoBERT...' : 'Phân tích phản hồi mới'}
            </button>
          </div>
        </div>
      </header>

      {/* RULE CONFIGURATION PANEL */}
      {showRuleConfig && (
        <section className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Cấu hình quy tắc xếp loại Điểm mạnh / Cần cải thiện
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Kết hợp ngưỡng điểm đánh giá định lượng (thang 5) và tỷ lệ phản hồi tiêu cực từ PhoBERT. Thay đổi được áp dụng tức thì.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRules(DEFAULT_RULES)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw size={13} />
              Khôi phục mặc định
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <label className="block rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <span className="block text-[11px] font-bold text-slate-600">Điểm mạnh (≥)</span>
              <input
                type="number"
                step="0.1"
                min="1"
                max="5"
                value={rules.strengthMinScore}
                onChange={(e) => setRules((r) => ({ ...r, strengthMinScore: Number(e.target.value) || 0 }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-bold text-slate-800"
              />
            </label>
            <label className="block rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <span className="block text-[11px] font-bold text-slate-600">Khá tốt (≥)</span>
              <input
                type="number"
                step="0.1"
                min="1"
                max="5"
                value={rules.goodMinScore}
                onChange={(e) => setRules((r) => ({ ...r, goodMinScore: Number(e.target.value) || 0 }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-bold text-slate-800"
              />
            </label>
            <label className="block rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <span className="block text-[11px] font-bold text-slate-600">Cần theo dõi (≥)</span>
              <input
                type="number"
                step="0.1"
                min="1"
                max="5"
                value={rules.watchMinScore}
                onChange={(e) => setRules((r) => ({ ...r, watchMinScore: Number(e.target.value) || 0 }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-bold text-slate-800"
              />
            </label>
            <label className="block rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <span className="block text-[11px] font-bold text-slate-600">Tiêu cực tối đa Điểm mạnh (%)</span>
              <input
                type="number"
                step="1"
                min="0"
                max="100"
                value={rules.maxNegativeForStrength}
                onChange={(e) =>
                  setRules((r) => ({ ...r, maxNegativeForStrength: Number(e.target.value) || 0 }))
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-bold text-slate-800"
              />
            </label>
            <label className="block rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <span className="block text-[11px] font-bold text-slate-600">Ngưỡng cảnh báo tiêu cực (%)</span>
              <input
                type="number"
                step="1"
                min="0"
                max="100"
                value={rules.highNegativeAlert}
                onChange={(e) => setRules((r) => ({ ...r, highNegativeAlert: Number(e.target.value) || 0 }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-bold text-slate-800"
              />
            </label>
            <label className="block rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <span className="block text-[11px] font-bold text-slate-600">Số lượt đề cập tối thiểu</span>
              <input
                type="number"
                step="1"
                min="1"
                max="50"
                value={rules.minMentions}
                onChange={(e) => setRules((r) => ({ ...r, minMentions: Number(e.target.value) || 1 }))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-bold text-slate-800"
              />
            </label>
          </div>
        </section>
      )}

      {(error || notice) && (
        <div
          role={error ? 'alert' : 'status'}
          className={`flex items-start gap-2 rounded-xl border p-4 text-sm ${
            error
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {error ? <AlertCircle size={18} className="mt-0.5 shrink-0" /> : <Sparkles size={18} className="mt-0.5 shrink-0" />}
          <span>{error || notice}</span>
        </div>
      )}

      {/* PHẦN A: BỘ LỌC DỮ LIỆU PHÂN TÍCH */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-slate-600">
            <Filter size={15} className="text-blue-700" />
            Bộ lọc dữ liệu phân tích
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                isDetailLevel
                  ? 'bg-indigo-100 text-indigo-800'
                  : 'bg-blue-50 text-blue-800'
              }`}
            >
              {isDetailLevel
                ? 'Cấp độ 2: Phân tích chi tiết'
                : 'Cấp độ 1: Phân tích tổng quan'}
            </span>
            {(selectedFacultyId || selectedCourseId || selectedLecturerId || selectedSectionId) && (
              <button
                type="button"
                onClick={resetScopeFilters}
                className="text-xs font-bold text-blue-700 hover:text-blue-900"
              >
                Về tổng quan
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">Học kỳ</span>
            <select
              value={selectedTermId}
              onChange={(event) => handleTermChange(event.target.value)}
              disabled={loadingOptions}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Chọn học kỳ</option>
              {terms.map((term) => (
                <option key={term.term_id} value={term.term_id}>
                  {term.term_name} ({term.academic_year})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">Đợt khảo sát</span>
            <select
              value={selectedCampaignId}
              onChange={(event) => handleCampaignChange(event.target.value)}
              disabled={loadingOptions || campaignsForTerm.length === 0}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Chọn đợt khảo sát</option>
              {campaignsForTerm.map((campaign) => (
                <option key={campaign.campaign_id} value={campaign.campaign_id}>
                  {campaign.campaign_name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">Khoa</span>
            <select
              value={selectedFacultyId}
              onChange={(event) => handleFacultyChange(event.target.value)}
              disabled={!selectedCampaignId || facultyOptions.length === 0}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Tất cả khoa</option>
              {facultyOptions.map((faculty) => (
                <option key={faculty.faculty_id} value={faculty.faculty_id}>
                  {faculty.faculty_name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">Học phần</span>
            <select
              value={selectedCourseId}
              onChange={(event) => handleCourseChange(event.target.value)}
              disabled={!selectedCampaignId || filteredCourseOptions.length === 0}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Tất cả học phần</option>
              {filteredCourseOptions.map((course) => (
                <option key={course.course_id} value={course.course_id}>
                  {course.course_code} · {course.course_name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">Giảng viên</span>
            <select
              value={selectedLecturerId}
              onChange={(event) => handleLecturerChange(event.target.value)}
              disabled={!selectedCampaignId || filteredLecturerOptions.length === 0}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Tất cả giảng viên</option>
              {filteredLecturerOptions.map((lecturer) => (
                <option key={lecturer.lecturer_id} value={lecturer.lecturer_id}>
                  {lecturer.lecturer_name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-slate-700">Lớp học phần</span>
            <select
              value={selectedSectionId}
              onChange={(event) => handleSectionChange(event.target.value)}
              disabled={!selectedCampaignId || filteredSectionDropdownOptions.length === 0}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Tất cả lớp học phần</option>
              {filteredSectionDropdownOptions.map((sec) => (
                <option key={sec.section_id} value={sec.section_id}>
                  {sec.section_code} · {sec.course_code} ({sec.lecturer_name})
                </option>
              ))}
            </select>
          </label>
        </div>

        {selectedCampaign && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <span className="rounded-full bg-blue-50 px-2.5 py-1 font-bold text-blue-800">
              {selectedTerm ? `${selectedTerm.term_name} · ${selectedTerm.academic_year}` : 'Học kỳ'}
            </span>
            <span>{selectedCampaign.campaign_name}</span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold">
              {selectedCampaign.status === 'open' ? 'Đang mở' : selectedCampaign.status}
            </span>
            {activeSectionMeta && (
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-bold text-indigo-800">
                Lớp HP: {activeSectionMeta.section_code} · GV: {activeSectionMeta.lecturer_name}
              </span>
            )}
          </div>
        )}
      </section>

      {loadingOptions ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
          Đang tải học kỳ và đợt khảo sát...
        </div>
      ) : !selectedCampaignId ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <MessageSquareText size={32} className="mx-auto text-slate-300" />
          <h2 className="mt-3 text-base font-bold text-slate-800">Chưa có đợt khảo sát để phân tích</h2>
          <p className="mt-1 text-sm text-slate-500">
            Hãy tạo đợt khảo sát và thu thập phản hồi trước khi xem thống kê NLP.
          </p>
        </div>
      ) : loadingAnalytics && !analytics ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">
          Đang tổng hợp kết quả phân tích...
        </div>
      ) : analytics ? (
        <>
          {/* PHẦN B: 4 THẺ KPI TỔNG QUAN */}
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">Tổng phản hồi văn bản</p>
                <MessageSquareText size={16} className="text-blue-600" />
              </div>
              <p className="mt-2 text-2xl font-black text-slate-900">{analytics.total_comments}</p>
              <p className="mt-1 text-[11px] text-slate-500">
                Đã phân tích: <strong>{analytics.analyzed_comments}</strong>
                {analytics.pending_comments > 0 ? ` · Chờ: ${analytics.pending_comments}` : ''}
              </p>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-blue-900">Điểm đánh giá trung bình</p>
                <Star size={16} className="text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-black text-[#002060]">
                {analytics.average_rating !== null && analytics.average_rating !== undefined
                  ? `${formatScore(analytics.average_rating)}/5`
                  : 'Chưa có'}
              </p>
              <p className="mt-1 text-[11px] text-blue-800/80">
                {overallBadge.label} · {analytics.respondent_count || 0} sinh viên ({analytics.rating_count || 0} lượt chấm)
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-emerald-800">Phản hồi tích cực (PhoBERT)</p>
                <CheckCircle2 size={16} className="text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-black text-emerald-700">{formatPercent(positiveRate)}</p>
              <p className="mt-1 text-[11px] text-emerald-700/80">
                {positiveItem?.count || 0} phản hồi tích cực
                {neutralItem ? ` · ${neutralItem.count} trung tính` : ''}
              </p>
            </div>

            <div className="rounded-2xl border border-rose-100 bg-rose-50/70 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-rose-800">Phản hồi tiêu cực (PhoBERT)</p>
                <XCircle size={16} className="text-rose-600" />
              </div>
              <p className="mt-2 text-2xl font-black text-rose-700">{formatPercent(negativeRate)}</p>
              <p className="mt-1 text-[11px] text-rose-700/80">
                {negativeItem?.count || 0} phản hồi tiêu cực cần lưu ý
              </p>
            </div>
          </section>

          {analytics.analyzed_comments === 0 ? (
            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5 text-sm text-blue-900">
              Chưa có phản hồi văn bản nào được phân tích trong phạm vi này. Nhấn <strong>Phân tích phản hồi mới</strong> để chạy PhoBERT.
            </div>
          ) : (
            <>
              {/* PHẦN C & D: BIỂU ĐỒ CẢM XÚC & BIỂU ĐỒ CHỦ ĐỀ */}
              <section className="grid gap-5 xl:grid-cols-2">
                <Panel
                  title="Phân bố cảm xúc phản hồi"
                  subtitle="Tỷ lệ nhãn cảm xúc dự đoán từ phản hồi văn bản qua PhoBERT."
                  icon={BarChart3}
                >
                  <div className="relative mx-auto h-72 max-w-md">
                    <Doughnut data={doughnutData} options={doughnutOptions} />
                    <div className="pointer-events-none absolute inset-x-0 top-[38%] text-center">
                      <p className="text-2xl font-black text-slate-900">{analytics.analyzed_comments}</p>
                      <p className="text-[11px] font-semibold text-slate-500">đã phân tích</p>
                    </div>
                  </div>
                </Panel>

                <Panel
                  title="Các chủ đề được sinh viên đề cập nhiều nhất"
                  subtitle="Một phản hồi có thể gắn nhiều chủ đề nên tổng lượt đề cập có thể lớn hơn tổng số phản hồi."
                  icon={MessageSquareText}
                >
                  <div className="h-72">
                    {topicDetails.length > 0 ? (
                      <Bar data={topicBarData} options={topicBarOptions} />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-slate-400">
                        Chưa có dữ liệu chủ đề.
                      </div>
                    )}
                  </div>
                </Panel>
              </section>

              {/* PHẦN E: BIỂU ĐỒ CẢM XÚC THEO TỪNG CHỦ ĐỀ */}
              <Panel
                title="Mức độ cảm xúc theo từng chủ đề"
                subtitle="So sánh số lượt phản hồi tích cực, trung tính và tiêu cực trong từng chủ đề để nhận diện nhanh điểm mạnh và vấn đề."
                icon={Filter}
              >
                <div className="h-80">
                  {topicSentiments.length > 0 ? (
                    <Bar data={stackedTopicData} options={stackedTopicOptions} />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-slate-400">
                      Chưa có dữ liệu cảm xúc theo chủ đề.
                    </div>
                  )}
                </div>
              </Panel>
            </>
          )}

          {/* PHẦN 3: ĐÁNH GIÁ CHI TIẾT HỌC PHẦN & NHẬN ĐỊNH TỔNG HỢP */}
          <section ref={detailRef} className="scroll-mt-5">
            <Panel
              title="ĐÁNH GIÁ CHI TIẾT HỌC PHẦN & NHẬN ĐỊNH TỔNG HỢP"
              subtitle="Kết hợp điểm đánh giá định lượng theo từng khía cạnh và kết quả phân tích cảm xúc NLP để tổng hợp điểm mạnh, vấn đề cần cải thiện và gợi ý."
              icon={Award}
              rightSlot={
                <span className={`rounded-full border px-3 py-1 text-xs font-extrabold ${overallBadge.className}`}>
                  {overallBadge.label}
                </span>
              }
            >
              <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <BookOpen size={17} className="text-[#002060]" />
                      <h3 className="text-base font-black text-slate-900">{detailHeaderTitle}</h3>
                    </div>
                    {detailHeaderMeta && (
                      <p className="mt-1 text-xs font-medium text-slate-500">{detailHeaderMeta}</p>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center sm:gap-4">
                    <div className="rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Điểm TB</p>
                      <p className="mt-0.5 text-base font-black text-[#002060]">
                        {analytics.average_rating !== null && analytics.average_rating !== undefined
                          ? `${formatScore(analytics.average_rating)}/5`
                          : '—'}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Sinh viên</p>
                      <p className="mt-0.5 text-base font-black text-slate-800">
                        {analytics.respondent_count || 0}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Tích cực / Tiêu cực</p>
                      <p className="mt-0.5 text-sm font-black">
                        <span className="text-emerald-600">{formatPercent(positiveRate)}</span>
                        <span className="mx-1 text-slate-300">/</span>
                        <span className="text-rose-600">{formatPercent(negativeRate)}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ĐÁNH GIÁ THEO TỪNG KHÍA CẠNH */}
              <div className="mb-6">
                <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wide text-slate-500">
                  Đánh giá theo từng khía cạnh (Định lượng + NLP)
                </h3>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {evaluatedAspects.map((aspect) => {
                    const score = aspect.average_score;
                    const barWidth =
                      score !== null && score !== undefined
                        ? Math.max(0, Math.min(100, (score / 5) * 100))
                        : Math.max(0, Math.min(100, aspect.positive_percentage));
                    return (
                      <div
                        key={aspect.topic_code}
                        className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-200"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-extrabold text-slate-800">
                            {aspect.topic_name}
                          </span>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${aspect.evaluation.badgeClass}`}
                          >
                            {aspect.evaluation.label}
                          </span>
                        </div>
                        <div className="mt-2 flex items-baseline justify-between">
                          <span className="text-lg font-black text-slate-900">
                            {score !== null && score !== undefined ? `${formatScore(score)}/5` : 'Chưa có điểm'}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {aspect.total_mentions} đề cập ({aspect.negative_count} tiêu cực)
                          </span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${aspect.evaluation.barClass}`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* NHẬN ĐỊNH TỔNG HỢP */}
              <div className="grid gap-4 lg:grid-cols-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                  <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-emerald-800">
                    <CheckCircle2 size={16} />
                    Điểm mạnh
                  </div>
                  {synthesis.strengths.length > 0 ? (
                    <ul className="space-y-2 text-xs leading-5 text-emerald-950">
                      {synthesis.strengths.map((text, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                          <span>{text}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-emerald-800/80">
                      Chưa có khía cạnh nào vượt ngưỡng điểm mạnh hiện tại.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4">
                  <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-rose-800">
                    <TrendingDown size={16} />
                    Những vấn đề cần cải thiện
                  </div>
                  {synthesis.weaknesses.length > 0 ? (
                    <ul className="space-y-2 text-xs leading-5 text-rose-950">
                      {synthesis.weaknesses.map((item) => (
                        <li key={item.topic_code} className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600" />
                            <span>{item.text}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setTopicFilter(item.topic_code);
                              setFeedbackPage(0);
                              feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }}
                            className="shrink-0 font-bold text-blue-800 hover:underline"
                          >
                            Xem
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-rose-800/80">
                      Chưa phát hiện khía cạnh nào dưới ngưỡng cảnh báo.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                  <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-blue-900">
                    <Lightbulb size={16} />
                    Đề xuất cải thiện
                  </div>
                  {synthesis.suggestions.length > 0 ? (
                    <ul className="space-y-2 text-xs leading-5 text-slate-800">
                      {synthesis.suggestions.map((text, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                          <span>{text}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-blue-900/80">
                      Duy trì chất lượng giảng dạy hiện tại và tiếp tục theo dõi phản hồi ở các đợt tiếp theo.
                    </p>
                  )}
                </div>
              </div>
            </Panel>
          </section>

          {/* BẢNG SO SÁNH CÁC LỚP HỌC PHẦN (HỌC PHẦN + GIẢNG VIÊN + HỌC KỲ) */}
          <Panel
            title="So sánh theo Lớp học phần (Học phần · Giảng viên)"
            subtitle="Nhấn vào một lớp học phần để chuyển nhanh sang chế độ xem chi tiết (Cấp độ 2) cho đúng lớp và giảng viên đó."
            icon={Users}
          >
            {displayedSections.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">
                Chưa có lớp học phần nào được phân công khảo sát trong phạm vi đã chọn.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wide text-slate-500">
                      <th className="px-3 py-3">Lớp HP</th>
                      <th className="px-3 py-3">Học phần</th>
                      <th className="px-3 py-3">Giảng viên</th>
                      <th className="px-3 py-3 text-center">Điểm TB</th>
                      <th className="px-3 py-3 text-center">Nhận xét</th>
                      <th className="px-3 py-3">Cảm xúc NLP</th>
                      <th className="px-3 py-3">Chủ đề nổi bật</th>
                      <th className="px-3 py-3 text-right">Tiêu cực</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayedSections.map((sec) => {
                      const sentimentTotal = Object.values(sec.sentiment_counts || {}).reduce(
                        (total, count) => total + count,
                        0
                      );
                      const isSelected = String(sec.section_id) === selectedSectionId;
                      return (
                        <tr
                          key={sec.section_id}
                          onClick={() => {
                            handleSectionChange(String(sec.section_id));
                            detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                          className={`cursor-pointer transition hover:bg-blue-50/60 ${
                            isSelected ? 'bg-blue-50' : ''
                          }`}
                        >
                          <td className="px-3 py-3 font-extrabold text-[#002060]">{sec.section_code}</td>
                          <td className="px-3 py-3">
                            <span className="font-bold text-slate-800">{sec.course_code}</span>
                            <span className="mt-0.5 block text-slate-600">{sec.course_name}</span>
                          </td>
                          <td className="px-3 py-3 font-medium text-slate-700">{sec.lecturer_name}</td>
                          <td className="px-3 py-3 text-center font-extrabold text-[#002060]">
                            {sec.average_rating !== null && sec.average_rating !== undefined
                              ? `${formatScore(sec.average_rating)}/5`
                              : '—'}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <strong className="text-slate-800">{sec.analyzed_comments}</strong>
                            <span className="text-slate-400"> / {sec.total_comments}</span>
                          </td>
                          <td className="min-w-44 px-3 py-3">
                            <div className="flex h-2 overflow-hidden rounded-full bg-slate-100">
                              {['positive', 'neutral', 'negative'].map((code) => {
                                const count = sec.sentiment_counts?.[code] || 0;
                                const width = sentimentTotal ? (count / sentimentTotal) * 100 : 0;
                                return (
                                  <span
                                    key={code}
                                    title={`${SENTIMENT_LABELS[code]}: ${count}`}
                                    style={{ width: `${width}%`, backgroundColor: getSentimentColor(code) }}
                                  />
                                );
                              })}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-slate-600">
                            {(sec.top_topics || []).slice(0, 2).map((topic) => topic.topic_name).join(', ') || '—'}
                          </td>
                          <td className="px-3 py-3 text-right font-bold text-rose-700">
                            {formatPercent(sec.negative_percentage)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          {/* DANH SÁCH NHẬN XÉT ẨN DANH */}
          <section ref={feedbackRef} className="scroll-mt-5">
            <Panel
              title="Nhận xét văn bản đã phân tích (Ẩn danh)"
              subtitle="Tra cứu nhận xét gốc làm căn cứ cho kết quả phân tích; độ tin cậy là mức chắc chắn của mô hình PhoBERT."
              icon={FileText}
            >
              <div className="mb-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                <label className="relative block xl:col-span-2">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={feedbackSearch}
                    onChange={(event) => {
                      setFeedbackSearch(event.target.value);
                      setFeedbackPage(0);
                    }}
                    placeholder="Tìm trong nội dung nhận xét..."
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  />
                </label>
                <select
                  value={sentimentFilter}
                  onChange={(event) => {
                    setSentimentFilter(event.target.value);
                    setFeedbackPage(0);
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-blue-700"
                >
                  <option value="">Tất cả cảm xúc</option>
                  {Object.entries(SENTIMENT_LABELS).map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
                <select
                  value={topicFilter}
                  onChange={(event) => {
                    setTopicFilter(event.target.value);
                    setFeedbackPage(0);
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-blue-700"
                >
                  <option value="">Tất cả chủ đề</option>
                  {topicDetails.map((topic) => (
                    <option key={topic.topic_code} value={topic.topic_code}>
                      {topic.topic_name}
                    </option>
                  ))}
                </select>
              </div>

              {loadingFeedback ? (
                <p className="py-8 text-center text-sm text-slate-500">Đang tải nhận xét...</p>
              ) : feedback.items?.length ? (
                <div className="space-y-3">
                  {feedback.items.map((item) => (
                    <article key={item.analysis_id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-extrabold text-slate-800">
                            {item.course_code} · {item.course_name}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {item.section_code} · {item.lecturer_name}
                          </span>
                        </div>
                        <span
                          className="rounded-full px-2.5 py-1 text-[10px] font-extrabold"
                          style={{
                            backgroundColor: `${getSentimentColor(
                              item.sentiment === 'Tích cực'
                                ? 'positive'
                                : item.sentiment === 'Trung tính'
                                ? 'neutral'
                                : item.sentiment === 'Tiêu cực'
                                ? 'negative'
                                : ''
                            )}1a`,
                            color: getSentimentColor(
                              item.sentiment === 'Tích cực'
                                ? 'positive'
                                : item.sentiment === 'Trung tính'
                                ? 'neutral'
                                : item.sentiment === 'Tiêu cực'
                                ? 'negative'
                                : ''
                            ),
                          }}
                        >
                          {item.sentiment}
                        </span>
                      </div>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                        {item.original_text}
                      </p>
                      <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-[minmax(180px,0.7fr)_1.3fr]">
                        <div>
                          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Độ tin cậy cảm xúc
                          </p>
                          <ConfidenceBar value={item.sentiment_confidence} />
                        </div>
                        <div>
                          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                            Chủ đề và độ tin cậy
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {item.topic_details?.length ? (
                              item.topic_details.map((topic) => (
                                <span
                                  key={topic.topic_code}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-900"
                                >
                                  {topic.topic_name}
                                  {topic.confidence !== null && topic.confidence !== undefined && (
                                    <span className="text-blue-600">{Math.round(topic.confidence * 100)}%</span>
                                  )}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-400">Chưa gán chủ đề</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50 py-10 text-center text-sm text-slate-500">
                  Không có nhận xét phù hợp với bộ lọc.
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <span className="text-xs text-slate-500">
                  {feedback.total} nhận xét · Trang {Math.min(feedbackPage + 1, pageCount)} / {pageCount}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={feedbackPage === 0 || loadingFeedback}
                    onClick={() => setFeedbackPage((page) => Math.max(0, page - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
                  >
                    <ChevronLeft size={14} />
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={feedbackPage + 1 >= pageCount || loadingFeedback || currentPageCount === 0}
                    onClick={() => setFeedbackPage((page) => page + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
                  >
                    Sau
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </Panel>
          </section>
        </>
      ) : null}
    </div>
  );
}
