import { AlertCircle, RotateCcw } from 'lucide-react'

export const Failure = ({ message, retry }: { message: string; retry: () => void }) =>
  <div className="failure" role="alert">
    <AlertCircle size={19} /><span>{message}</span>
    <button className="outline" onClick={retry}><RotateCcw size={15} />Retry</button>
  </div>

export const Loading = () =>
  <div className="loading" role="status" aria-label="Loading workspace">
    {[1, 2, 3].map(n => <div key={n}><i /><i /><i /></div>)}
  </div>
