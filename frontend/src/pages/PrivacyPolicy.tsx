import { motion } from 'framer-motion'
import { Shield, Lock, Eye, Database, Cookie, Mail, UserCheck, AlertTriangle } from 'lucide-react'

export default function PrivacyPolicy() {
  const sections = [
    {
      icon: Database,
      title: "Information We Collect",
      content: [
        {
          subtitle: "Personal Information",
          text: "When you create an account or make a booking, we collect your name, email address, phone number, and payment information. This information is essential to provide our services."
        },
        {
          subtitle: "Usage Data",
          text: "We automatically collect information about how you interact with Vento, including pages visited, events viewed, search queries, and device information."
        },
        {
          subtitle: "Event Data",
          text: "If you're an organizer, we collect event details, venue information, and attendee data to facilitate event management."
        }
      ]
    },
    {
      icon: Lock,
      title: "How We Protect Your Data",
      content: [
        {
          subtitle: "Encryption",
          text: "All data is encrypted in transit using TLS 1.3 and at rest using AES-256 encryption. Your passwords are hashed using bcrypt with a work factor of 12."
        },
        {
          subtitle: "Payment Security",
          text: "Currently using a mock payment system for development. No real payment data is processed or stored."
        },
        {
          subtitle: "Access Controls",
          text: "We implement strict role-based access controls and regularly audit access logs to prevent unauthorized data access."
        }
      ]
    },
    {
      icon: Eye,
      title: "How We Use Your Information",
      content: [
        {
          subtitle: "Service Delivery",
          text: "To create accounts, process bookings, send tickets, and provide customer support."
        },
        {
          subtitle: "Personalization",
          text: "Our AI uses your preferences and history to provide personalized event recommendations."
        },
        {
          subtitle: "Communications",
          text: "To send booking confirmations, event reminders, important updates, and promotional content (with your consent)."
        },
        {
          subtitle: "Analytics",
          text: "To understand usage patterns and improve our platform's features and performance."
        }
      ]
    },
    {
      icon: UserCheck,
      title: "Your Rights",
      content: [
        {
          subtitle: "Access & Portability",
          text: "You can request a copy of all your personal data at any time through your account settings."
        },
        {
          subtitle: "Correction",
          text: "You can update your personal information through your profile settings or by contacting us."
        },
        {
          subtitle: "Deletion",
          text: "You can request deletion of your account and personal data. Some data may be retained for legal compliance."
        },
        {
          subtitle: "Opt-out",
          text: "You can opt out of marketing communications at any time while still receiving essential service emails."
        }
      ]
    },
    {
      icon: Cookie,
      title: "Cookies & Tracking",
      content: [
        {
          subtitle: "Essential Cookies",
          text: "Required for authentication, security, and basic functionality. Cannot be disabled."
        },
        {
          subtitle: "Analytics Cookies",
          text: "Help us understand how you use Vento. Can be disabled via cookie preferences."
        },
        {
          subtitle: "Marketing Cookies",
          text: "Used for personalized recommendations and advertising. Require your explicit consent."
        }
      ]
    },
    {
      icon: Mail,
      title: "Data Sharing",
      content: [
        {
          subtitle: "Event Organizers",
          text: "When you book an event, we share your name and contact information with the organizer for event management purposes."
        },
        {
          subtitle: "Service Providers",
          text: "We share data with trusted partners (payment processors, email services, cloud hosting) who help us operate Vento."
        },
        {
          subtitle: "Legal Requirements",
          text: "We may disclose data when required by law or to protect our rights, safety, and property."
        },
        {
          subtitle: "No Selling",
          text: "We never sell your personal information to third parties."
        }
      ]
    },
    {
      icon: AlertTriangle,
      title: "Data Retention",
      content: [
        {
          subtitle: "Active Accounts",
          text: "Your data is retained while your account is active and for a reasonable period after for analytics and legal purposes."
        },
        {
          subtitle: "Financial Records",
          text: "Transaction data is retained for 7 years to comply with tax and accounting regulations."
        },
        {
          subtitle: "Deleted Accounts",
          text: "Personal data is deleted within 30 days of account deletion, except where legally required to retain."
        }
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
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-teal-100 mb-6">
            <Shield className="w-8 h-8 text-teal-600" />
          </div>
          <h1 className="text-4xl font-bold text-gray-800 mb-4">Privacy Policy</h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            At Vento, we take your privacy seriously. This policy explains how we collect, 
            use, and protect your personal information.
          </p>
          <p className="text-gray-500 text-sm mt-4">
            Last updated: November 29, 2025
          </p>
        </motion.div>

        <div className="space-y-8">
          {sections.map((section, index) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="card p-6"
            >
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-xl bg-teal-100 flex items-center justify-center">
                  <section.icon className="w-6 h-6 text-teal-600" />
                </div>
                <h2 className="text-2xl font-semibold text-gray-800">{section.title}</h2>
              </div>
              
              <div className="space-y-4">
                {section.content.map((item, i) => (
                  <div key={i} className="pl-4 border-l-2 border-teal-200">
                    <h3 className="text-lg font-medium text-gray-700 mb-1">{item.subtitle}</h3>
                    <p className="text-gray-500">{item.text}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Contact Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="mt-12 text-center"
        >
          <div className="card p-8 bg-gradient-to-r from-teal-50 to-emerald-50">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Questions About Your Privacy?</h2>
            <p className="text-gray-600 mb-6">
              If you have any questions or concerns about this privacy policy or how we handle your data, 
              please don't hesitate to contact us.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <a
                href="mailto:privacy@Vento.app"
                className="btn-primary px-6 py-2"
              >
                <Mail className="w-4 h-4 mr-2" />
                privacy@Vento.app
              </a>
              <span className="text-gray-500">
                Data Protection Officer: Vento Privacy Team
              </span>
            </div>
          </div>
        </motion.div>

        {/* Indian Compliance Notice */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-8 p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg"
        >
          <p className="text-amber-300 text-sm">
            <strong>Compliance Notice:</strong> This privacy policy complies with the Information Technology 
            (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011 
            under the Information Technology Act, 2000 of India. For users in the European Union, we also comply 
            with GDPR requirements.
          </p>
        </motion.div>
      </div>
    </div>
  )
}

