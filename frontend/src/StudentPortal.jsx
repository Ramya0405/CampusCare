import { useState } from 'react'
import { api } from './services/api'
import { Ticket, Send, CheckCircle2 } from 'lucide-react'
import './StudentPortal.css'

function StudentPortal() {
  const [form, setForm] = useState({
    subject: '',
    requester_email: '',
    category: 'Incident',
    description: '',
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [ticketId, setTicketId] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setTicketId('')

    try {
      const result = await api.createTicket({
        subject: form.subject.trim(),
        requester_email: form.requester_email.trim(),
        category: form.category,
        description: form.description.trim(),
      })

      const id = String(
        result.ticket_id ??
        result.name ??
        result.id ??
        result.message?.ticket_id ??
        result.message?.name ??
        ''
      )

      if (!id) {
        throw new Error('Complaint submitted, but ticket ID could not be identified. Contact support.')
      }

      setTicketId(id)
      setForm({
        subject: '',
        requester_email: '',
        category: 'Incident',
        description: '',
      })
    } catch (err) {
      setError(err.message || 'Could not submit your complaint.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="student-page">
      <header className="student-header">
        <div className="student-brand">
          <Ticket size={25} />
          <span>CampusCare</span>
        </div>
        <a href="/admin">Staff login</a>
      </header>

      <section className="student-content">
        <div className="student-intro">
          <p className="eyebrow">STUDENT SUPPORT</p>
          <h1>How can we help you?</h1>
          <p>Submit your complaint or support request. Our support team will review it.</p>
        </div>

        {ticketId ? (
          <div className="student-success">
            <CheckCircle2 size={42} />
            <h2>Complaint submitted successfully!</h2>
            <p>Your ticket ID is:</p>
            <strong>{ticketId}</strong>
            <p>Save this ID for future reference.</p>
            <button onClick={() => setTicketId('')}>
              Submit another complaint
            </button>
          </div>
        ) : (
          <form className="student-form" onSubmit={handleSubmit}>
            {error && <p role="alert" className="student-error">{error}</p>}

            <label>
              Subject
              <input
                required
                maxLength={140}
                value={form.subject}
                onChange={(event) => setForm({ ...form, subject: event.target.value })}
                placeholder="Briefly describe your issue"
              />
            </label>

            <label>
              Student email
              <input
                required
                type="email"
                value={form.requester_email}
                onChange={(event) => setForm({ ...form, requester_email: event.target.value })}
                placeholder="you@example.com"
              />
            </label>

            <label>
              Complaint category
              <select
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
              >
                <option>Incident</option>
                <option>Bug</option>
                <option>Question</option>
              </select>
            </label>

            <label>
              Describe your complaint
              <textarea
                required
                rows={5}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="Explain your issue in detail..."
              />
            </label>

            <button type="submit" disabled={loading}>
              <Send size={17} />
              {loading ? 'Submitting...' : 'Submit complaint'}
            </button>
          </form>
        )}
      </section>

      <footer className="student-footer">
        CampusCare Student Support
      </footer>
    </main>
  )
}

export default StudentPortal
