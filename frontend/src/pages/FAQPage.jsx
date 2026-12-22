import { motion } from "framer-motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { HelpCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { SEO } from "@/components/SEO";

const faqs = [
  {
    q: "What are your hours of operation?",
    a: "We're open seven days a week — early mornings on weekdays and full weekend hours. Check our gym page for the current schedule and any special holiday hours.",
  },
  {
    q: "Where are you located?",
    a: "Mayfair Fitness is at 7416 Frankford Ave, Philadelphia, PA 19136, right in the heart of Northeast Philly between Mayfair and Holmesburg.",
  },
  {
    q: "Do you offer guest passes or trial visits?",
    a: "Yes! First-time visitors can request a free 1-day pass through our Free Pass page. Just bring a photo ID for your first visit.",
  },
  {
    q: "Do you offer personal training?",
    a: "Yes. Our experienced trainers offer one-on-one coaching and custom programs. Ask at the front desk about availability and rates.",
  },
  {
    q: "How do I cancel my membership?",
    a: "Submit a cancellation request through our website using the Cancellation Request form, or stop by the club. Your membership agreement may require advance notice. Someone from our team will reach out to assist you through the process.",
  },
  {
    q: "How do I update my contact information or billing?",
    a: "Visit the club in person with a valid ID, or contact us by phone or email. The front desk can help with billing or payment issues.",
  },
  {
    q: "Who do I contact for support?",
    a: "For general questions, use our Contact Us form or call (267) 343-4500. For feedback about your experience, use our Feedback form. For cancellation requests, use the Cancellation Request page.",
  },
];

export default function FAQPage() {
  return (
    <div className="min-h-screen pt-20" data-testid="faq-page">
      <SEO
        title="Frequently Asked Questions"
        description="Answers to common questions about Mayfair Fitness - hours, location, free day passes, personal training, memberships, and support."
        url="/support"
      />
      <section className="py-12 md:py-20 px-4 md:px-8">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-brand-maroon/20 flex items-center justify-center">
              <HelpCircle className="w-8 h-8 text-brand-maroon" />
            </div>
            <h1 className="text-4xl md:text-5xl font-heading font-black text-gray-900 mb-10 text-center" data-testid="faq-heading">
              FREQUENTLY ASKED QUESTIONS
            </h1>
            <Accordion type="single" collapsible className="space-y-0">
              {faqs.map((faq, index) => (
                <AccordionItem key={index} value={`item-${index}`} className="border-gray-200">
                  <AccordionTrigger className="text-gray-900 hover:text-brand-maroon py-5 text-left">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-gray-700">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            <p className="text-gray-600 text-center mt-10">
              Still have questions? <Link to="/contact" className="text-brand-maroon hover:underline font-medium">Contact us</Link> and we'll get back to you shortly.
            </p>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
