import React from 'react';
import { CheckCircle2, Circle, Loader2, Cpu, Globe, Scale } from 'lucide-react';
import { motion } from 'framer-motion';

export default function PipelineProgress({ status }) {
  const steps = [
    { id: 'extracting', label: 'Extracting Claims', desc: 'Deconstructing text into atomic facts', Icon: Cpu },
    { id: 'searching',  label: 'Web Retrieval',     desc: 'Querying live data sources',          Icon: Globe },
    { id: 'verifying',  label: 'AI Verification',   desc: 'LLM synthesis & cross-referencing',   Icon: Scale },
  ];

  const getStatus = (id) => {
    const order = ['extracting', 'searching', 'verifying', 'done'];
    const ci = order.indexOf(status);
    const si = order.indexOf(id);
    if (ci > si) return 'complete';
    if (ci === si) return 'current';
    return 'upcoming';
  };

  return (
    <div>
      <h3 className="pipeline-title">Intelligence Sweep in Progress</h3>
      <div className="pipeline-steps">
        {steps.map((step, i) => {
          const s = getStatus(step.id);
          const { Icon } = step;
          return (
            <motion.div key={step.id} className={`pipeline-step ${s}`}
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
              <div className="pipeline-step-header">
                <div className="pipeline-icon">
                  {s === 'complete' ? <CheckCircle2 size={26} /> :
                   s === 'current'  ? <Loader2 size={26} style={{ animation: 'spin 0.8s linear infinite' }} /> :
                                      <Circle size={26} />}
                </div>
                <div>
                  <div className="pipeline-step-name">{step.label}</div>
                  <div className="pipeline-step-desc">{step.desc}</div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
