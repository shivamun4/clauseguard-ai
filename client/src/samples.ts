export interface SampleContract {
  id: string;
  label: string;
  documentName: string;
  text: string;
}

export const SAMPLE_CONTRACTS: SampleContract[] = [
  {
    id: 'offer-letter',
    label: 'Job Offer Letter',
    documentName: 'Senior_Dev_Offer_Letter.txt',
    text: `EMPLOYMENT OFFER LETTER

Candidate: Aarav Sharma (aarav.sharma@example.com, +91 9876543210, PAN ABCDE1234F)
Role: Software Engineer

1. Compensation & Bond:
The Employee will receive an annual CTC of INR 14,00,000. A mandatory 24-month training bond applies; if the Employee resigns before 24 months, the Employee shall pay liquidated damages of INR 2,50,000 and forfeit all unpaid salary and bonus.

2. Intellectual Property:
Employee assigns all right, title, and interest worldwide in all inventions, intellectual property, and ideas created during employment, whether or not conceived during working hours or using personal equipment.

3. Non-Compete:
Employee shall not directly or indirectly work or compete with any competitor or similar business for 24 months following termination.

4. Termination:
The Company may terminate this agreement immediately without prior notice and without any compensation.

5. Severability:
If any provision of this agreement is held invalid or unenforceable, the remaining provisions shall remain in full force and effect.`,
  },
  {
    id: 'freelance',
    label: 'Freelance Contract',
    documentName: 'Freelance_WebDev_Agreement.txt',
    text: `FREELANCE SERVICES AGREEMENT

Client: NovaTech Labs (billing@novatech.example.com)
Contractor: Priya Verma (+91 9123456789)

1. Scope & Revisions:
Contractor will deliver the web portal MVP. Client is entitled to unlimited revisions until final satisfaction without additional compensation.

2. Payment Terms:
Invoices shall be paid Net 90 days, and payment is contingent upon receipt of payment from the client end customer.

3. Liability & Indemnity:
Contractor agrees to unlimited liability and shall indemnify, defend, and hold harmless the Company from any and all claims, direct, indirect, or consequential damages.

4. Renewal & Changes:
This agreement shall automatically renew for successive 1 year terms unless cancelled 60 days prior. Client reserves the right to modify these terms at any time without prior notice.

5. Dispute Resolution:
All disputes shall be resolved via binding arbitration in the exclusive jurisdiction of courts in Delaware, and Contractor waives any right to a jury trial or court.`,
  },
  {
    id: 'nda',
    label: 'Balanced NDA',
    documentName: 'Mutual_NDA_Standard.txt',
    text: `MUTUAL NON-DISCLOSURE AGREEMENT

Contact: legal@partnercorp.example.com

1. Purpose:
Both parties wish to explore a potential software integration partnership.

2. Payment for Pilot:
Any pilot engineering invoices shall be settled within 15 business days of receiving an invoice.

3. Termination:
Either party may terminate this agreement with 30 days' prior written notice.

4. Confidentiality:
Confidentiality obligations shall survive in perpetuity for trade secrets, while general business information remains protected for 3 years.

5. Severability:
If any provision of this agreement is found invalid or unenforceable, the remaining provisions shall remain in full force and effect.`,
  },
];
