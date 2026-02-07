import React from "react";

function Contact() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-green-50 via-white to-blue-50" />
        <div className="pointer-events-none absolute -top-40 -left-24 h-[28rem] w-[28rem] rounded-full bg-gradient-to-br from-emerald-300/40 to-emerald-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-gradient-to-tr from-blue-300/40 to-blue-500/30 blur-3xl" />
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <div className="order-2 lg:order-1 bg-white/90 backdrop-blur rounded-2xl shadow-strong border border-gray-100 p-8">
            <h2 className="text-2xl font-extrabold text-gray-900 mb-2">Get in touch</h2>
            <p className="text-gray-600 mb-6">Have a question or feedback? Send us a message.</p>
            <div className="mb-4">
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">Email</label>
              <input id="email" name="email" type="email" className="w-full bg-gray-50 rounded-md border border-gray-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200 text-base text-gray-700 py-2 px-3 transition"/>
            </div>
            <div className="mb-6">
              <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-2">Message</label>
              <textarea id="message" name="message" className="w-full bg-gray-50 rounded-md border border-gray-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200 h-32 text-base text-gray-700 py-2 px-3 transition resize-none"/>
            </div>
            <button className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-lg shadow-medium transition">Submit</button>
            <p className="text-xs text-gray-500 mt-4">We typically respond within 1-2 business days.</p>
          </div>
          <div className="order-1 lg:order-2 rounded-2xl overflow-hidden shadow-strong border border-gray-100">
        <iframe
          width="100%"
          height="100%"
          title="map"
              className="min-h-[360px]"
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d27628.78489285981!2d72.3335362241937!3d30.048385643062296!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x393cea9efdd0497d%3A0xdd4be5baafe2fc1d!2zVmVoYXJpLCBWZWhhcmkg2Yjbgdin2pHbjCwgUHVuamFiLCBQYWtpc3Rhbg!5e0!3m2!1sen!2s!4v1698577689599!5m2!1sen!2s"
        ></iframe>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Contact;
