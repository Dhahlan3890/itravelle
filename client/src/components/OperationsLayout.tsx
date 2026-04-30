import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

export default function OperationsLayout() {
  return (
    <div className="flex h-full bg-[#f8f7f4]">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
