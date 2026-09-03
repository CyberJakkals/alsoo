import { site } from '@/config/site'

export interface PolicySection {
  heading?: string
  body: Array<string>
  list?: Array<string>
}

export interface Policy {
  slug: string
  title: string
  intro: string
  updated: string
  sections: Array<PolicySection>
}

const UPDATED = '3 September 2026'

export const policies: Record<string, Policy> = {
  'shipping-and-returns': {
    slug: 'shipping-and-returns',
    title: 'Shipping & Returns',
    updated: UPDATED,
    intro:
      'Plain terms, no small print games. If something arrives wrong, we sort it out.',
    sections: [
      {
        heading: 'Where we deliver, and what it costs',
        body: [
          'We deliver across South Africa. Delivery is a flat R120.00 per order, wherever you are and however much you order — one flask or twenty, the fee is the same. It is added at checkout and shown before you pay.',
          'All product prices on this site include VAT.',
        ],
      },
      {
        heading: 'The two formats ship differently',
        body: [
          'Powder Add-Water flasks are shelf-stable, so they travel as ordinary parcels. Expect two to four working days in the major centres and a little longer for outlying areas.',
          'Pre-Mixed Frozen flasks have to stay frozen, so they ship in insulated packaging on a cold chain and only go out on days that let them reach you still frozen. That means fewer dispatch days and a shorter list of delivery areas. If we cannot get frozen stock to you safely, we will tell you before you pay rather than after.',
        ],
      },
      {
        heading: 'When your order goes out',
        body: [
          'Orders placed before 11:00 on a working day are picked the same day. Anything after that, or over a weekend or public holiday, goes out on the next working day. You will get a tracking link by email as soon as the parcel is collected.',
        ],
      },
      {
        heading: 'If something is wrong when it arrives',
        body: [
          'Contact us within 48 hours of delivery and we will replace it or refund it — your choice. Photographs help but are not compulsory. This covers:',
        ],
        list: [
          'Frozen flasks that arrived thawed or leaking',
          'A cracked flask or a damaged lid',
          'The wrong function, flavour or format in the box',
          'Anything past its date on arrival',
        ],
      },
      {
        heading: 'Changing your mind',
        body: [
          'Unopened Powder Add-Water flasks can be returned within 14 days of delivery for a refund of the product price. Get in touch first so we can give you a return address; return shipping is on you unless the order was our mistake.',
          'For food-safety reasons we cannot accept returns of Pre-Mixed Frozen flasks, or of anything that has been opened, once it has left the cold chain. If there is a problem with a frozen order, we will always replace or refund it instead.',
        ],
      },
      {
        heading: 'Cancelling an order',
        body: [
          `Email ${site.email} as soon as you can. If the parcel has not been collected yet we will cancel and refund in full. If it is already with the courier, treat it as a return once it arrives.`,
        ],
      },
      {
        heading: 'Refund timing',
        body: [
          'Approved refunds go back to the original payment method within five to seven working days of us receiving the return or agreeing the replacement. Your bank may take a couple of days more to show it.',
        ],
      },
      {
        heading: 'Nothing here removes your rights',
        body: [
          'These terms sit alongside the Consumer Protection Act. Whatever the law gives you, you keep.',
        ],
      },
    ],
  },

  privacy: {
    slug: 'privacy',
    title: 'Privacy Policy',
    updated: UPDATED,
    intro:
      'We collect as little as we can get away with, we do not sell it, and you can ask us to delete it whenever you like.',
    sections: [
      {
        heading: 'What we collect',
        body: ['Only what we need to do the job:'],
        list: [
          'Your name, email, delivery address and phone number when you place an order',
          'Your email address if you join our mailing list',
          'Whatever you choose to write in a contact or hospitality enquiry',
          'Basic, aggregated traffic statistics — which pages get visited, on what kind of device',
        ],
      },
      {
        heading: 'What we do with it',
        body: [
          'We use your details to get your order to you, to answer your questions, and — only if you asked for it — to email you about launches and new flavours. That is the whole list.',
          'We do not sell, rent or trade your personal information. Not to advertisers, not to anyone.',
        ],
      },
      {
        heading: 'Who else touches it',
        body: [
          'A few service providers help us operate, and they only ever see what they need to: our payment gateway, Payfast, takes your payment and handles your card details on its own secure page; Bob Go, who we book couriers through, gets your name, contact details and delivery address so your parcel can be collected and delivered; our email provider sends the emails; and our hosting provider runs the site, the order database and the form submissions. Your card number is entered on Payfast\'s page, never on ours — we never see it and never store it.',
        ],
      },
      {
        heading: 'Cookies',
        body: [
          'Your bag and your delivery details are kept in your own browser\'s local storage, not on our servers, so they survive a trip to the payment gateway and back. You can clear them at any time by clearing site data. Beyond that the site uses only anonymous analytics so we can tell which pages are useful. No advertising trackers.',
        ],
      },
      {
        heading: 'How long we keep it',
        body: [
          'Order records are kept for five years because tax law says so. Mailing-list addresses are kept until you unsubscribe. Enquiries are kept for two years, then deleted.',
        ],
      },
      {
        heading: 'Your rights',
        body: [
          `Under POPIA you can ask us what we hold about you, ask us to correct it, ask us to delete it, or tell us to stop emailing you. Email ${site.email} and we will act on it within 30 days. Every marketing email has a working unsubscribe link, and using it takes effect immediately.`,
        ],
      },
      {
        heading: 'Children',
        body: [
          'This site is not aimed at children under 18, and we do not knowingly collect their information.',
        ],
      },
      {
        heading: 'Changes',
        body: [
          'If this policy changes we will update the date at the top of the page, and if the change is significant we will say so by email.',
        ],
      },
    ],
  },

  terms: {
    slug: 'terms',
    title: 'Terms of Use',
    updated: UPDATED,
    intro:
      'The ground rules for using this site and buying from us. Short, and in normal words.',
    sections: [
      {
        heading: 'Who you are dealing with',
        body: [
          `${site.name}${site.trademark} is a South African functional iced coffee brand based in ${site.city}. You can reach us at ${site.email} about anything on this page.`,
        ],
      },
      {
        heading: 'Using the site',
        body: [
          'Browse, read, share a link, order some coffee. Please do not attempt to break, scrape or overload the site, or use it to do anything illegal.',
        ],
      },
      {
        heading: 'Product information',
        body: [
          'We work hard to describe the range accurately. Photography is styled, so the drink in your hand will not be a pixel-perfect match for the picture, and we may improve recipes or packaging over time. The label on the flask is always the authoritative source for ingredients, allergens and nutrition — please read it, especially if you have an allergy.',
        ],
      },
      {
        heading: 'Health and wellbeing',
        body: [
          'ALSOO.™ is food, not medicine. Nothing on this site is medical advice, and none of it is intended to diagnose, treat, cure or prevent any condition. If you are pregnant, breastfeeding, taking medication or managing a health condition, check with your doctor before adding a functional product to your routine.',
        ],
      },
      {
        heading: 'Orders and pricing',
        body: [
          'Orders are placed on this site and paid for through Payfast, who handle the card details — we never see or store them. Every price shown includes VAT, and delivery is a flat R120.00 per order, added at checkout before you pay. Your order is only accepted once we have confirmation of payment from the gateway. If a product turns out to be mispriced or out of stock after you have ordered, we will contact you and either correct it with your agreement or refund you in full.',
        ],
      },
      {
        heading: 'Our brand',
        body: [
          'The ALSOO.™ name, logo, packaging design, photography and site copy belong to us. Please do not use them commercially without asking. Sharing a photo of your flask on social media is not only fine, it is encouraged.',
        ],
      },
      {
        heading: 'Liability',
        body: [
          'We take responsibility for our products being what we say they are. Beyond that, and to the extent the law allows, we are not liable for indirect losses arising from use of this site. Nothing here limits your rights under the Consumer Protection Act.',
        ],
      },
      {
        heading: 'Governing law',
        body: [
          'These terms are governed by South African law, and any dispute will be dealt with in the South African courts.',
        ],
      },
    ],
  },
}

export const policyList = Object.values(policies)
