'use client';

import { useState } from 'react';
import { ChevronDown, ThumbsUp, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface FAQItem {
    id: number;
    question: string;
    answer: string;
    helpful: number;
}

interface ProductFAQProps {
    faqs: FAQItem[];
    productName: string;
}

export function ProductFAQ({ faqs, productName }: ProductFAQProps) {
    const [openItems, setOpenItems] = useState<Set<number>>(new Set([faqs[0]?.id]));
    const [helpfulClicked, setHelpfulClicked] = useState<Set<number>>(new Set());

    const toggleItem = (id: number) => {
        setOpenItems(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) {
                newSet.delete(id);
            } else {
                newSet.add(id);
            }
            return newSet;
        });
    };

    const handleHelpful = (id: number) => {
        setHelpfulClicked(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) {
                newSet.delete(id);
            } else {
                newSet.add(id);
            }
            return newSet;
        });
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-slate-900">Frequently Asked Questions</h3>
                <Button variant="outline" size="sm" className="gap-2">
                    <MessageCircle className="w-4 h-4" />
                    Ask a Question
                </Button>
            </div>

            {/* FAQ Accordion */}
            <div className="space-y-3">
                {faqs.map((faq) => {
                    const isOpen = openItems.has(faq.id);
                    const isHelpful = helpfulClicked.has(faq.id);

                    return (
                        <div
                            key={faq.id}
                            className={cn(
                                "border rounded-xl transition-all",
                                isOpen
                                    ? "border-primary-200 bg-primary-50/30 shadow-sm"
                                    : "border-slate-200 bg-white hover:border-slate-300"
                            )}
                        >
                            {/* Question */}
                            <button
                                onClick={() => toggleItem(faq.id)}
                                className="w-full flex items-center justify-between p-5 text-left transition-colors hover:bg-slate-50/50 rounded-xl"
                            >
                                <span className="font-semibold text-slate-900 pr-4">{faq.question}</span>
                                <ChevronDown
                                    className={cn(
                                        "w-5 h-5 text-slate-500 flex-shrink-0 transition-transform duration-200",
                                        isOpen && "rotate-180"
                                    )}
                                />
                            </button>

                            {/* Answer */}
                            <div
                                className={cn(
                                    "grid transition-all duration-200",
                                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                                )}
                            >
                                <div className="overflow-hidden">
                                    <div className="px-5 pb-5 space-y-3">
                                        <p className="text-slate-600 leading-relaxed">{faq.answer}</p>

                                        {/* Helpful Button */}
                                        <div className="flex items-center gap-3 pt-2 border-t border-slate-200">
                                            <span className="text-sm text-slate-600">Was this helpful?</span>
                                            <button
                                                onClick={() => handleHelpful(faq.id)}
                                                className={cn(
                                                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                                                    isHelpful
                                                        ? "bg-primary-100 text-primary-700"
                                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                                )}
                                            >
                                                <ThumbsUp className="w-4 h-4" />
                                                <span>{faq.helpful + (isHelpful ? 1 : 0)}</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* SEO Structured Data */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "FAQPage",
                        "mainEntity": faqs.map(faq => ({
                            "@type": "Question",
                            "name": faq.question,
                            "acceptedAnswer": {
                                "@type": "Answer",
                                "text": faq.answer
                            }
                        }))
                    })
                }}
            />
        </div>
    );
}

// Default FAQ items for common product questions
export const getDefaultFAQs = (productName: string): FAQItem[] => [
    {
        id: 1,
        question: "What is the delivery time for this product?",
        answer: "Standard delivery takes 2-3 business days. Express delivery is available for next-day delivery if ordered before 2 PM. Delivery times may vary based on your location.",
        helpful: 24
    },
    {
        id: 2,
        question: "What is your return policy?",
        answer: "We offer a 30-day return policy for unused items in their original packaging. Simply contact our customer service team to initiate a return. Refunds are processed within 5-7 business days.",
        helpful: 18
    },
    {
        id: 3,
        question: "Is this product compatible with...?",
        answer: `This ${productName} is compatible with most standard configurations. Please check the product specifications tab for detailed compatibility information. If you're unsure, feel free to contact us.`,
        helpful: 15
    },
    {
        id: 4,
        question: "Do you offer bulk discounts?",
        answer: "Yes! We offer competitive bulk pricing for orders over minimum quantities. Contact our sales team for a custom quote based on your requirements.",
        helpful: 12
    },
    {
        id: 5,
        question: "What payment methods do you accept?",
        answer: "We accept all major credit cards, debit cards, bank transfers, and business accounts. Net payment terms are available for verified business customers.",
        helpful: 9
    }
];
