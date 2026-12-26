"use client";

const enquiryCopy = {
  heading: "Let’s Talk About Your Goals",
  description: "This enquiry form is shown for preview only. Please do not enter personal information.",
  buttonLabel: "Submit Form",
};

export default function SharedEnquiryForm({ copy = enquiryCopy }: {
  copy?: { heading: string | null; description: string | null; buttonLabel: string };
}) {
  const inputClass = `
    block w-full min-w-0
    rounded-none
    border-0 border-b
    border-[#D8D8D8]
    bg-transparent

    px-0
    py-[18px]

    text-[14px]
    sm:text-[15px]
    lg:text-[16px]

    leading-[1.6]
    text-[#0B253B]
    placeholder:text-[#777777]

    outline-none
    focus:border-[#79B8B9]

    transition-colors
    duration-300
  `;
  return (
  <div
    className="
      relative w-full min-w-0

      rounded-[20px]
      bg-[#FAF7F4]

      px-5 py-8
      sm:px-8 sm:py-10
      md:px-10
      lg:px-9 lg:py-10
      xl:px-10 xl:py-12
    "
  >
    {/* Form Heading */}

    {copy.heading && <h2
      className="
        font-serif
        font-bold
        text-[#0B253B]

        text-[20px]
        sm:text-[20px]
        md:text-[22px]
        lg:text-[24px]

        leading-[1.5]
      "
    >
      {copy.heading}
    </h2>}

    {/* Form Description */}

    {copy.description && <p
      className="
        mt-4

        text-[14px]
        md:text-[15px]
        lg:text-[16px]

        leading-[1.6]
        text-[#333333]
      "
    >
      {copy.description}
    </p>}

    {/* ========================================
        FORM FIELDS
    ======================================== */}

    <form
      autoComplete="off"
      inert
      onSubmit={(event) => event.preventDefault()}
      className="mt-2"
    >
      {/* Name */}

      <div>
        <label
          htmlFor="enquiry-name"
          className="sr-only"
        >
          Your Name
        </label>

        <input
          id="enquiry-name"
          type="text"
          name="name"
          placeholder="Your Name (Required)"
          required
          className={inputClass}
        />
      </div>

      {/* Email */}

      <div>
        <label
          htmlFor="enquiry-email"
          className="sr-only"
        >
          Email
        </label>

        <input
          id="enquiry-email"
          type="email"
          name="email"
          placeholder="Email (Required)"
          required
          className={inputClass}
        />
      </div>

      {/* Phone Number */}

      <div>
        <label
          htmlFor="enquiry-phone"
          className="sr-only"
        >
          Phone Number
        </label>

        <input
          id="enquiry-phone"
          type="tel"
          name="phone"
          placeholder="Phone Number (Required)"
          required
          className={inputClass}
        />
      </div>

      {/* Enquiry Subject */}

      <div>
        <label
          htmlFor="enquiry-subject"
          className="sr-only"
        >
          What Can We Help You With?
        </label>

        <input
          id="enquiry-subject"
          type="text"
          name="subject"
          placeholder="What Can We Help You With? (Required)"
          required
          className={inputClass}
        />
      </div>

      {/* Additional Message */}

      <div>
        <label
          htmlFor="enquiry-message"
          className="sr-only"
        >
          Would You Like To Add Anything?
        </label>

        <textarea
          id="enquiry-message"
          name="message"
          rows={2}
          placeholder="Would You Like To Add Anything?"
          className={
            inputClass +
            " min-h-[80px] resize-y"
          }
        />
      </div>

      {/* Newsletter Checkbox */}

      <label
        className="
          mt-4
          flex items-start
          gap-3
          cursor-pointer
        "
      >
        <input
          type="checkbox"
          name="newsletter"
          className="
            mt-1
            h-[19px]
            w-[19px]
            shrink-0

            cursor-pointer
            accent-[#0B253B]
          "
        />

        <span
          className="
            text-[13px]
            sm:text-[14px]
            lg:text-[15px]

            leading-[1.6]
            text-[#777777]
          "
        >
          Yes, I would like to subscribe to the
          Avail Aesthetics MD newsletter to receive
          clinic news and updates.
        </span>
      </label>

      {/* Submit Button */}

      <div
        className="
          mt-4
          flex justify-center
        "
      >
        <button
          type="submit"
          disabled
          className="
            inline-flex
            min-h-[50px]

            items-center
            justify-center

            rounded-full
            bg-[#0B253B]

            px-7 py-3
            sm:px-8

            text-[16px]
            md:text-[17px]
            lg:text-[18px]

            font-medium
            text-white

            transition-colors
            duration-300
          "
        >
          {copy.buttonLabel}
        </button>
      </div>
    </form>
  </div>
  );
}
