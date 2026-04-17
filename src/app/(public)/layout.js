export const metadata = {
  title: 'PadhAQ - Public Pages',
  description: 'Public pages for PadhAQ quiz platform',
}

export default function PublicLayout({ children }) {
  return (
    <div className="public-layout">
      {children}
    </div>
  )
}
