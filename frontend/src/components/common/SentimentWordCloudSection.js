import React, { useState, useMemo } from 'react';
import { InteractiveWordCloud } from './InteractiveWordCloud';
import { DataTable } from './DataTable';
import { Badge } from '../ui/badge';

// Default columns for CSAT feedback table
const CSAT_FEEDBACK_COLUMNS = [
  { key: 'csat_id', label: 'CSAT ID', render: (val) => <span className="font-mono text-slate-700 font-medium">{val}</span> },
  { key: 'topic', label: 'Topic', render: (val) => <span className="text-slate-700">{val}</span> },
  { key: 'mention', label: 'Mention', render: (val) => <span className="font-mono text-slate-600">{val}</span> },
  {
    key: 'csat_type',
    label: 'CSAT Type',
    render: (val) => (
      <Badge className={val === 'Positive' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200/60' : 'bg-amber-100 text-amber-700 border border-amber-200/60'}>
        {val}
      </Badge>
    ),
  },
  { key: 'word_from_cloud', label: 'Word from Word Cloud', render: (val) => <span className="font-medium text-rose-600">{val}</span> },
  { key: 'feedback_provider', label: 'Feedback Provider', render: (val) => <span className="text-slate-600">{val}</span> },
  { key: 'detailed_feedback', label: 'Detailed Feedback', render: (val) => <span className="text-slate-700 text-left max-w-md block">{val}</span> },
];

// Fallback demo data when API does not return csat_feedback (covers all word cloud themes)
const DEMO_CSAT_FEEDBACK = [
  { id: 'CSAT-1001', csat_id: 'CSAT-1001', topic: 'Infrastructure', mention: 12, csat_type: 'Positive', word_from_cloud: 'CWG 2030', feedback_provider: 'Citizen App', detailed_feedback: 'Preparations for CWG 2030 are visible; roads and signage improving.' },
  { id: 'CSAT-1002', csat_id: 'CSAT-1002', topic: 'Culture', mention: 8, csat_type: 'Positive', word_from_cloud: 'Heritage', feedback_provider: 'Survey', detailed_feedback: 'Heritage walks in the old city are well organized and informative.' },
  { id: 'CSAT-1003', csat_id: 'CSAT-1003', topic: 'Sports', mention: 15, csat_type: 'Constructive', word_from_cloud: 'Olympics 2036', feedback_provider: 'Ward Office', detailed_feedback: 'Looking forward to Olympics 2036; hope facilities are ready on time.' },
  { id: 'CSAT-1004', csat_id: 'CSAT-1004', topic: 'Development', mention: 6, csat_type: 'Constructive', word_from_cloud: 'Tourism', feedback_provider: 'Email', detailed_feedback: 'Tourism potential is high; need better last-mile connectivity.' },
  { id: 'CSAT-1005', csat_id: 'CSAT-1005', topic: 'Services', mention: 22, csat_type: 'Positive', word_from_cloud: 'Great Work', feedback_provider: 'Citizen App', detailed_feedback: 'Great work by sanitation staff in our area this month.' },
  { id: 'CSAT-1006', csat_id: 'CSAT-1006', topic: 'Infrastructure', mention: 9, csat_type: 'Constructive', word_from_cloud: 'Need Improvement', feedback_provider: 'Helpline', detailed_feedback: 'Need improvement in street lighting on the main road.' },
  { id: 'CSAT-1007', csat_id: 'CSAT-1007', topic: 'Governance', mention: 4, csat_type: 'Positive', word_from_cloud: 'CWG 2030', feedback_provider: 'Social Media', detailed_feedback: 'CWG 2030 infrastructure projects are boosting local employment.' },
  { id: 'CSAT-1008', csat_id: 'CSAT-1008', topic: 'Culture', mention: 11, csat_type: 'Positive', word_from_cloud: 'Heritage', feedback_provider: 'NGO Partner', detailed_feedback: 'Heritage conservation efforts are appreciated by the community.' },
  { id: 'CSAT-1009', csat_id: 'CSAT-1009', topic: 'Infrastructure', mention: 7, csat_type: 'Positive', word_from_cloud: 'Infrastructure', feedback_provider: 'Citizen App', detailed_feedback: 'Infrastructure upgrades in our ward have reduced waterlogging.' },
  { id: 'CSAT-1010', csat_id: 'CSAT-1010', topic: 'Services', mention: 14, csat_type: 'Positive', word_from_cloud: 'Cleanliness', feedback_provider: 'Survey', detailed_feedback: 'Cleanliness drive has made the market area much better.' },
  { id: 'CSAT-1011', csat_id: 'CSAT-1011', topic: 'Services', mention: 18, csat_type: 'Constructive', word_from_cloud: 'Water Supply', feedback_provider: 'Ward Office', detailed_feedback: 'Request to extend water supply hours in summer.' },
  { id: 'CSAT-1012', csat_id: 'CSAT-1012', topic: 'Infrastructure', mention: 10, csat_type: 'Positive', word_from_cloud: 'Roads', feedback_provider: 'Helpline', detailed_feedback: 'Road resurfacing on the main stretch was done well.' },
  { id: 'CSAT-1013', csat_id: 'CSAT-1013', topic: 'Safety', mention: 5, csat_type: 'Positive', word_from_cloud: 'Safety', feedback_provider: 'Email', detailed_feedback: 'Street patrols have increased; we feel safer in the evening.' },
  { id: 'CSAT-1014', csat_id: 'CSAT-1014', topic: 'Infrastructure', mention: 8, csat_type: 'Constructive', word_from_cloud: 'Street Lights', feedback_provider: 'Citizen App', detailed_feedback: 'Several poles are still non-functional in the colony.' },
  { id: 'CSAT-1015', csat_id: 'CSAT-1015', topic: 'Governance', mention: 20, csat_type: 'Positive', word_from_cloud: 'Smart City', feedback_provider: 'Social Media', detailed_feedback: 'Smart city app has made it easy to report issues.' },
  { id: 'CSAT-1016', csat_id: 'CSAT-1016', topic: 'Services', mention: 11, csat_type: 'Positive', word_from_cloud: 'Civic Services', feedback_provider: 'Survey', detailed_feedback: 'Birth certificate and NOC process was smooth and quick.' },
  { id: 'CSAT-1017', csat_id: 'CSAT-1017', topic: 'Governance', mention: 9, csat_type: 'Constructive', word_from_cloud: 'Response Time', feedback_provider: 'NGO Partner', detailed_feedback: 'Response time for grievance could be better; had to follow up twice.' },
  { id: 'CSAT-1018', csat_id: 'CSAT-1018', topic: 'Governance', mention: 16, csat_type: 'Positive', word_from_cloud: 'Grievance Redressal', feedback_provider: 'Citizen App', detailed_feedback: 'Grievance portal is user-friendly; status updates are clear.' },
  { id: 'CSAT-1019', csat_id: 'CSAT-1019', topic: 'Infrastructure', mention: 13, csat_type: 'Constructive', word_from_cloud: 'Traffic', feedback_provider: 'Ward Office', detailed_feedback: 'Peak-hour traffic management needs improvement.' },
  { id: 'CSAT-1020', csat_id: 'CSAT-1020', topic: 'Environment', mention: 17, csat_type: 'Positive', word_from_cloud: 'Waste Management', feedback_provider: 'Helpline', detailed_feedback: 'Door-to-door waste collection is consistent in our area.' },
  { id: 'CSAT-1021', csat_id: 'CSAT-1021', topic: 'Environment', mention: 6, csat_type: 'Constructive', word_from_cloud: 'Air Quality', feedback_provider: 'Email', detailed_feedback: 'Construction dust control in the zone needs stricter enforcement.' },
  { id: 'CSAT-1022', csat_id: 'CSAT-1022', topic: 'Events', mention: 19, csat_type: 'Positive', word_from_cloud: 'CWG 2030', feedback_provider: 'Survey', detailed_feedback: 'Excited about CWG 2030; stadium and transport upgrades are on track.' },
  { id: 'CSAT-1023', csat_id: 'CSAT-1023', topic: 'Culture', mention: 7, csat_type: 'Constructive', word_from_cloud: 'Heritage', feedback_provider: 'Citizen App', detailed_feedback: 'Heritage buildings in the precinct need better maintenance and signage.' },
  { id: 'CSAT-1024', csat_id: 'CSAT-1024', topic: 'Sports', mention: 14, csat_type: 'Constructive', word_from_cloud: 'Olympics 2036', feedback_provider: 'Ward Office', detailed_feedback: 'Olympics 2036 preparations should include better public transport links.' },
  { id: 'CSAT-1025', csat_id: 'CSAT-1025', topic: 'Tourism', mention: 11, csat_type: 'Positive', word_from_cloud: 'Tourism', feedback_provider: 'Email', detailed_feedback: 'Tourism signage and information kiosks are helpful for outsiders.' },
  { id: 'CSAT-1026', csat_id: 'CSAT-1026', topic: 'Services', mention: 23, csat_type: 'Positive', word_from_cloud: 'Great Work', feedback_provider: 'Helpline', detailed_feedback: 'Great work on the footpath repair; walking is much safer now.' },
  { id: 'CSAT-1027', csat_id: 'CSAT-1027', topic: 'Infrastructure', mention: 10, csat_type: 'Constructive', word_from_cloud: 'Need Improvement', feedback_provider: 'Social Media', detailed_feedback: 'Need improvement in complaint resolution time and follow-up.' },
  { id: 'CSAT-1028', csat_id: 'CSAT-1028', topic: 'Development', mention: 8, csat_type: 'Positive', word_from_cloud: 'Infrastructure', feedback_provider: 'NGO Partner', detailed_feedback: 'Infrastructure for cyclists and pedestrians has improved.' },
  { id: 'CSAT-1029', csat_id: 'CSAT-1029', topic: 'Services', mention: 15, csat_type: 'Constructive', word_from_cloud: 'Cleanliness', feedback_provider: 'Citizen App', detailed_feedback: 'Request for more bins and cleaning in the park area.' },
  { id: 'CSAT-1030', csat_id: 'CSAT-1030', topic: 'Services', mention: 9, csat_type: 'Positive', word_from_cloud: 'Water Supply', feedback_provider: 'Survey', detailed_feedback: 'Water supply was restored quickly after the pipeline repair.' },
  { id: 'CSAT-1031', csat_id: 'CSAT-1031', topic: 'Infrastructure', mention: 12, csat_type: 'Constructive', word_from_cloud: 'Roads', feedback_provider: 'Ward Office', detailed_feedback: 'Request for speed breakers and better road surface on the link road.' },
  { id: 'CSAT-1032', csat_id: 'CSAT-1032', topic: 'Safety', mention: 6, csat_type: 'Positive', word_from_cloud: 'Safety', feedback_provider: 'Email', detailed_feedback: 'Safety at the bus stop has improved with new lights.' },
  { id: 'CSAT-1033', csat_id: 'CSAT-1033', topic: 'Infrastructure', mention: 13, csat_type: 'Positive', word_from_cloud: 'Street Lights', feedback_provider: 'Helpline', detailed_feedback: 'New LED street lights have brightened the main road.' },
  { id: 'CSAT-1034', csat_id: 'CSAT-1034', topic: 'Governance', mention: 21, csat_type: 'Positive', word_from_cloud: 'Smart City', feedback_provider: 'Citizen App', detailed_feedback: 'Smart parking and traffic info on the app are useful.' },
  { id: 'CSAT-1035', csat_id: 'CSAT-1035', topic: 'Services', mention: 8, csat_type: 'Positive', word_from_cloud: 'Civic Services', feedback_provider: 'Survey', detailed_feedback: 'Property tax payment and assessment process was clear.' },
  { id: 'CSAT-1036', csat_id: 'CSAT-1036', topic: 'Governance', mention: 17, csat_type: 'Positive', word_from_cloud: 'Response Time', feedback_provider: 'NGO Partner', detailed_feedback: 'Quick response to the water leak complaint; thank you.' },
  { id: 'CSAT-1037', csat_id: 'CSAT-1037', topic: 'Governance', mention: 11, csat_type: 'Positive', word_from_cloud: 'Grievance Redressal', feedback_provider: 'Ward Office', detailed_feedback: 'Grievance was resolved and we received a closure call.' },
  { id: 'CSAT-1038', csat_id: 'CSAT-1038', topic: 'Infrastructure', mention: 14, csat_type: 'Constructive', word_from_cloud: 'Traffic', feedback_provider: 'Email', detailed_feedback: 'Request for pedestrian crossing and signal near the school.' },
  { id: 'CSAT-1039', csat_id: 'CSAT-1039', topic: 'Environment', mention: 18, csat_type: 'Positive', word_from_cloud: 'Waste Management', feedback_provider: 'Citizen App', detailed_feedback: 'Waste collection timing is convenient; workers are courteous.' },
  { id: 'CSAT-1040', csat_id: 'CSAT-1040', topic: 'Environment', mention: 5, csat_type: 'Positive', word_from_cloud: 'Air Quality', feedback_provider: 'Survey', detailed_feedback: 'Green cover and tree planting have improved the local environment.' },
  { id: 'CSAT-1041', csat_id: 'CSAT-1041', topic: 'Development', mention: 16, csat_type: 'Positive', word_from_cloud: 'CWG 2030', feedback_provider: 'Helpline', detailed_feedback: 'CWG 2030 has brought more green spaces and pedestrian zones.' },
  { id: 'CSAT-1042', csat_id: 'CSAT-1042', topic: 'Culture', mention: 9, csat_type: 'Positive', word_from_cloud: 'Heritage', feedback_provider: 'Social Media', detailed_feedback: 'Thank you for preserving our heritage; the restoration work is commendable.' },
  { id: 'CSAT-1043', csat_id: 'CSAT-1043', topic: 'Sports', mention: 12, csat_type: 'Positive', word_from_cloud: 'Olympics 2036', feedback_provider: 'NGO Partner', detailed_feedback: 'Support for Olympics 2036; hope local athletes get training facilities.' },
  { id: 'CSAT-1044', csat_id: 'CSAT-1044', topic: 'Tourism', mention: 7, csat_type: 'Constructive', word_from_cloud: 'Tourism', feedback_provider: 'Ward Office', detailed_feedback: 'More tourism-friendly amenities like clean toilets and resting areas needed.' },
  { id: 'CSAT-1045', csat_id: 'CSAT-1045', topic: 'Services', mention: 20, csat_type: 'Positive', word_from_cloud: 'Great Work', feedback_provider: 'Citizen App', detailed_feedback: 'Great work by the ward office during the recent drive.' },
  { id: 'CSAT-1046', csat_id: 'CSAT-1046', topic: 'Services', mention: 4, csat_type: 'Constructive', word_from_cloud: 'Need Improvement', feedback_provider: 'Email', detailed_feedback: 'Need improvement in water pressure during morning hours.' },
  { id: 'CSAT-1047', csat_id: 'CSAT-1047', topic: 'Infrastructure', mention: 19, csat_type: 'Positive', word_from_cloud: 'Infrastructure', feedback_provider: 'Survey', detailed_feedback: 'Drainage and road widening have reduced flooding during rains.' },
  { id: 'CSAT-1048', csat_id: 'CSAT-1048', topic: 'Services', mention: 10, csat_type: 'Positive', word_from_cloud: 'Cleanliness', feedback_provider: 'Helpline', detailed_feedback: 'Cleanliness in the bus stand and surrounding area has improved.' },
  { id: 'CSAT-1049', csat_id: 'CSAT-1049', topic: 'Services', mention: 13, csat_type: 'Positive', word_from_cloud: 'Water Supply', feedback_provider: 'Ward Office', detailed_feedback: 'Regular water supply in our colony; thank you to the department.' },
  { id: 'CSAT-1050', csat_id: 'CSAT-1050', topic: 'Infrastructure', mention: 8, csat_type: 'Positive', word_from_cloud: 'Roads', feedback_provider: 'Citizen App', detailed_feedback: 'Road marking and signage have improved traffic flow.' },
  { id: 'CSAT-1051', csat_id: 'CSAT-1051', topic: 'Safety', mention: 11, csat_type: 'Positive', word_from_cloud: 'Safety', feedback_provider: 'NGO Partner', detailed_feedback: 'Women feel safer with the new patrol and helpline.' },
  { id: 'CSAT-1052', csat_id: 'CSAT-1052', topic: 'Infrastructure', mention: 6, csat_type: 'Constructive', word_from_cloud: 'Street Lights', feedback_provider: 'Survey', detailed_feedback: 'Request to fix flickering lights and replace broken poles.' },
  { id: 'CSAT-1053', csat_id: 'CSAT-1053', topic: 'Governance', mention: 22, csat_type: 'Positive', word_from_cloud: 'Smart City', feedback_provider: 'Email', detailed_feedback: 'Digital payment for civic services is convenient.' },
  { id: 'CSAT-1054', csat_id: 'CSAT-1054', topic: 'Services', mention: 15, csat_type: 'Positive', word_from_cloud: 'Civic Services', feedback_provider: 'Helpline', detailed_feedback: 'Encounter certificate and other documents were issued without delay.' },
  { id: 'CSAT-1055', csat_id: 'CSAT-1055', topic: 'Governance', mention: 9, csat_type: 'Positive', word_from_cloud: 'Response Time', feedback_provider: 'Citizen App', detailed_feedback: 'Response time for street light repair was acceptable.' },
  { id: 'CSAT-1056', csat_id: 'CSAT-1056', topic: 'Governance', mention: 18, csat_type: 'Constructive', word_from_cloud: 'Grievance Redressal', feedback_provider: 'Social Media', detailed_feedback: 'Appeal process for rejected grievances could be simpler.' },
  { id: 'CSAT-1057', csat_id: 'CSAT-1057', topic: 'Infrastructure', mention: 12, csat_type: 'Positive', word_from_cloud: 'Traffic', feedback_provider: 'Ward Office', detailed_feedback: 'New U-turn and lane markings have helped traffic flow.' },
  { id: 'CSAT-1058', csat_id: 'CSAT-1058', topic: 'Environment', mention: 14, csat_type: 'Positive', word_from_cloud: 'Waste Management', feedback_provider: 'Survey', detailed_feedback: 'Bulk waste pickup service was helpful during renovation.' },
  { id: 'CSAT-1059', csat_id: 'CSAT-1059', topic: 'Environment', mention: 7, csat_type: 'Constructive', word_from_cloud: 'Air Quality', feedback_provider: 'NGO Partner', detailed_feedback: 'Industrial emissions in the vicinity need better monitoring.' },
  { id: 'CSAT-1060', csat_id: 'CSAT-1060', topic: 'Events', mention: 24, csat_type: 'Positive', word_from_cloud: 'CWG 2030', feedback_provider: 'Citizen App', detailed_feedback: 'CWG 2030 infrastructure projects are boosting local employment.' },
];

/**
 * Word Cloud tab content for Citizen Sentiment: interactive word cloud + CSAT feedback table.
 * Clicking a word in the cloud filters the table by "Word from Word Cloud".
 */
export function SentimentWordCloudSection({ feedback = [] }) {
  const [selectedWord, setSelectedWord] = useState(null);

  const dataSource = Array.isArray(feedback) && feedback.length > 0 ? feedback : DEMO_CSAT_FEEDBACK;

  const filteredData = useMemo(() => {
    if (!selectedWord) return dataSource;
    return dataSource.filter((row) => row.word_from_cloud === selectedWord);
  }, [dataSource, selectedWord]);

  return (
    <div className="w-full space-y-8" data-testid="sentiment-word-cloud-section">
      <InteractiveWordCloud
        selectedWord={selectedWord}
        onWordSelect={setSelectedWord}
      />
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-heading font-bold text-slate-800">CSAT Feedback</h3>
          {selectedWord && (
            <Badge className="bg-rose-100 text-rose-700 border border-rose-200/60">
              Filtered by: {selectedWord}
            </Badge>
          )}
        </div>
        <p className="text-sm text-slate-500">
          {selectedWord
            ? `Showing feedback linked to "${selectedWord}". Click the word again in the cloud to clear filter.`
            : 'Click a word in the cloud above to filter this table by that theme.'}
        </p>
        <DataTable
          columns={CSAT_FEEDBACK_COLUMNS}
          data={filteredData}
          maxHeight={400}
          compact
          className="border border-slate-200/80 rounded-xl"
        />
      </div>
    </div>
  );
}
