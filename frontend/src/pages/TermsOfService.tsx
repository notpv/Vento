import { motion } from 'framer-motion'
import { FileText, Users, CreditCard, Calendar, Ban, Scale, AlertCircle, HelpCircle } from 'lucide-react'

export default function TermsOfService() {
  const sections = [
    {
      icon: Users,
      title: "1. Account Terms",
      content: [
        "You must be at least 18 years old to create an account and use Vento services.",
        "You are responsible for maintaining the security of your account and password.",
        "You may not use another user's account without permission.",
        "One person or legal entity may maintain only one free account.",
        "You are responsible for all content posted and activity that occurs under your account.",
        "Vento reserves the right to suspend or terminate accounts that violate these terms."
      ]
    },
    {
      icon: Calendar,
      title: "2. Event Creation & Management",
      content: [
        "Organizers must provide accurate and complete event information.",
        "Events must not promote illegal activities, discrimination, or violence.",
        "Organizers are responsible for delivering the event as described.",
        "Vento reserves the right to remove events that violate our community guidelines.",
        "Organizers must comply with all applicable local laws and regulations.",
        "Event capacity and ticket availability must be accurately represented."
      ]
    },
    {
      icon: CreditCard,
      title: "3. Payments & Refunds",
      content: [
        "Payment processing is currently handled through a mock payment system for development purposes.",
        "Ticket prices are set by event organizers. Vento charges a platform fee on paid tickets.",
        "Refund policies are set by individual event organizers and displayed before purchase.",
        "For cancelled events, full refunds are processed within 5-10 business days.",
        "Vento may charge a processing fee on refunds as per the organizer's policy.",
        "Currency for all transactions is Indian Rupees (₹) unless otherwise specified.",
        "GST will be applied as per Indian tax regulations."
      ]
    },
    {
      icon: Ban,
      title: "4. Prohibited Activities",
      content: [
        "Creating fake or misleading events to defraud attendees.",
        "Using bots or automated systems to purchase tickets in bulk.",
        "Reselling tickets above face value (scalping) without authorization.",
        "Harassment, abuse, or threatening behavior towards other users.",
        "Uploading malicious content, viruses, or harmful code.",
        "Attempting to access other users' accounts or data.",
        "Using Vento for money laundering or other illegal financial activities.",
        "Circumventing platform fees or security measures."
      ]
    },
    {
      icon: Scale,
      title: "5. Liability & Disclaimers",
      content: [
        "Vento is a platform connecting event organizers and attendees. We do not organize events ourselves.",
        "We do not guarantee the quality, safety, or legality of events listed on our platform.",
        "Organizers are solely responsible for their events, including safety and compliance.",
        "Vento is not liable for any injuries, damages, or losses at events.",
        "Our AI features provide recommendations and assistance but may not always be accurate.",
        "Maximum liability is limited to the amount paid for tickets in any claim.",
        "We are not responsible for third-party services linked from our platform."
      ]
    },
    {
      icon: FileText,
      title: "6. Intellectual Property",
      content: [
        "Vento's logo, branding, and platform design are protected intellectual property.",
        "Users retain ownership of content they create (event descriptions, images).",
        "By posting content, you grant Vento a license to display and promote it on our platform.",
        "You may not copy, modify, or distribute Vento's software or platform.",
        "User-generated content must not infringe on third-party copyrights or trademarks."
      ]
    },
    {
      icon: AlertCircle,
      title: "7. Termination",
      content: [
        "You may close your account at any time through account settings.",
        "Vento may suspend or terminate accounts for violations of these terms.",
        "Upon termination, your access to the platform ceases immediately.",
        "Organizers must fulfill obligations for already-ticketed events before closure.",
        "We may retain certain data for legal compliance after account termination.",
        "Unused account credits or balances may be forfeited upon termination for violation."
      ]
    },
    {
      icon: HelpCircle,
      title: "8. Dispute Resolution",
      content: [
        "Disputes between attendees and organizers should first be resolved directly.",
        "Vento may mediate disputes at its discretion but is not obligated to do so.",
        "Any legal disputes with Vento are subject to arbitration in India.",
        "The governing law is the Indian Contract Act, 1872 and IT Act, 2000.",
        "Jurisdiction for legal proceedings is exclusively in courts of [Your City], India.",
        "Class action lawsuits and jury trials are waived to the extent permitted by law."
      ]
    }
  ]

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 mb-6">
            <FileText className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-800 mb-4">Terms of Service</h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Welcome to Vento! These terms govern your use of our platform. 
            By using Vento, you agree to these terms.
          </p>
          <p className="text-gray-500 text-sm mt-4">
            Last updated: November 29, 2025 | Effective: November 29, 2025
          </p>
        </motion.div>

        {/* Introduction */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-6 mb-8"
        >
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Introduction</h2>
          <p className="text-gray-600 mb-4">
            Vento ("we", "our", "us") is an AI-powered event management platform that connects 
            event organizers with attendees. These Terms of Service ("Terms") apply to all users 
            of Vento, including attendees, event organizers, and administrators.
          </p>
          <p className="text-gray-600">
            By creating an account or using our services, you agree to be bound by these Terms. 
            If you do not agree, please do not use Vento.
          </p>
        </motion.div>

        {/* Terms Sections */}
        <div className="space-y-6">
          {sections.map((section, index) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: (index + 2) * 0.1 }}
              className="card p-6"
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                  <section.icon className="w-5 h-5 text-emerald-600" />
                </div>
                <h2 className="text-xl font-semibold text-gray-800">{section.title}</h2>
              </div>
              
              <ul className="space-y-3">
                {section.content.map((item, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 flex-shrink-0" />
                    <span className="text-gray-600">{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

        {/* Changes to Terms */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="mt-8 card p-6"
        >
          <h2 className="text-xl font-semibold text-gray-800 mb-4">9. Changes to These Terms</h2>
          <p className="text-gray-600 mb-4">
            We may update these Terms from time to time. When we make material changes, we will:
          </p>
          <ul className="space-y-2 text-gray-600">
            <li className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 flex-shrink-0" />
              <span>Notify you via email at least 30 days before the changes take effect</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 flex-shrink-0" />
              <span>Post a prominent notice on our platform</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 flex-shrink-0" />
              <span>Update the "Last updated" date at the top of this page</span>
            </li>
          </ul>
          <p className="text-gray-500 mt-4 text-sm">
            Your continued use of Vento after changes take effect constitutes acceptance of the new terms.
          </p>
        </motion.div>

        {/* Contact */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1 }}
          className="mt-8 text-center"
        >
          <div className="card p-8 bg-gradient-to-r from-emerald-50 to-teal-50">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Questions About These Terms?</h2>
            <p className="text-gray-600 mb-6">
              If you have questions about these Terms of Service, please contact our legal team.
            </p>
            <a
              href="mailto:legal@Vento.app"
              className="btn-primary inline-flex items-center px-6 py-2"
            >
              <FileText className="w-4 h-4 mr-2" />
              legal@Vento.app
            </a>
          </div>
        </motion.div>

        {/* Acceptance Notice */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="mt-8 p-4 bg-teal-500/10 border border-teal-500/30 rounded-lg"
        >
          <p className="text-teal-300 text-sm text-center">
            By using Vento, you acknowledge that you have read, understood, and agree to be bound 
            by these Terms of Service and our Privacy Policy.
          </p>
        </motion.div>
      </div>
    </div>
  )
}

