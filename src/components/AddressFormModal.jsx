import React, { useState, useEffect } from 'react';
import { X, MapPin, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Puducherry'
];

export default function AddressFormModal({ isOpen, onClose, addressToEdit = null }) {
  const { saveAddress } = useAuth();

  const [form, setForm] = useState({
    id: '',
    label: 'Home',
    name: '',
    phone: '',
    street: '',
    city: '',
    state: 'Karnataka',
    pin: '',
    isDefault: false,
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (addressToEdit) {
      setForm({
        id: addressToEdit.id || '',
        label: addressToEdit.label || 'Home',
        name: addressToEdit.name || '',
        phone: addressToEdit.phone || '',
        street: addressToEdit.street || '',
        city: addressToEdit.city || '',
        state: addressToEdit.state || 'Karnataka',
        pin: addressToEdit.pin || '',
        isDefault: Boolean(addressToEdit.isDefault),
      });
    } else {
      setForm({
        id: '',
        label: 'Home',
        name: '',
        phone: '',
        street: '',
        city: '',
        state: 'Karnataka',
        pin: '',
        isDefault: false,
      });
    }
    setErrors({});
  }, [addressToEdit, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const validateForm = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Full name is required';
    if (!form.phone.trim() || form.phone.trim().length < 7) errs.phone = 'Valid phone number is required';
    if (!form.street.trim() || form.street.trim().length < 5) errs.street = 'Street address is required';
    if (!form.city.trim()) errs.city = 'City is required';
    if (!/^\d{6}$/.test(form.pin.trim())) errs.pin = '6-digit PIN code is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setSubmitError('');
    try {
      const res = await saveAddress(form);
      if (res && res.error) {
        setSubmitError(res.error);
        setIsSubmitting(false);
      } else {
        setIsSubmitting(false);
        onClose();
      }
    } catch (err) {
      setSubmitError('Failed to save address. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] max-w-lg w-full p-6 sm:p-8 border border-[#E6E4DF] shadow-2xl relative animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#E6E4DF]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#5E6F52]/10 text-[#5E6F52] flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold text-[#1F2933]">
                {addressToEdit ? 'Edit Saved Address' : 'Add Delivery Address'}
              </h3>
              <p className="text-xs text-[#667085]">
                Save address for fast checkout & lab deliveries
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center text-[#1F2933] hover:bg-[#1F2933] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitError && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#1F2933] mb-1">Address Label</label>
            <div className="flex gap-2">
              {['Home', 'Office / Lab', 'University'].map((lbl) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, label: lbl }))}
                  className={`text-xs px-3.5 py-1.5 rounded-full border transition-all ${
                    form.label === lbl
                      ? 'bg-[#1F2933] text-white border-[#1F2933]'
                      : 'bg-[#F8F7F4] text-[#667085] border-[#E6E4DF] hover:border-[#1F2933]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1F2933] mb-1">Full Name *</label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Dr. Alex Mercer"
                className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl px-3 py-2 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
              />
              {errors.name && <p className="text-[10px] text-red-500 mt-0.5">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F2933] mb-1">Phone Number *</label>
              <input
                type="text"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl px-3 py-2 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
              />
              {errors.phone && <p className="text-[10px] text-red-500 mt-0.5">{errors.phone}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1F2933] mb-1">Street Address / Building *</label>
            <textarea
              name="street"
              rows={2}
              value={form.street}
              onChange={handleChange}
              placeholder="Suite 402, Stark Tech Park, Electronic City"
              className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl px-3 py-2 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
            />
            {errors.street && <p className="text-[10px] text-red-500 mt-0.5">{errors.street}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1F2933] mb-1">City *</label>
              <input
                type="text"
                name="city"
                value={form.city}
                onChange={handleChange}
                placeholder="Bengaluru"
                className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl px-3 py-2 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
              />
              {errors.city && <p className="text-[10px] text-red-500 mt-0.5">{errors.city}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F2933] mb-1">State *</label>
              <select
                name="state"
                value={form.state}
                onChange={handleChange}
                className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl px-3 py-2 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F2933] mb-1">PIN Code *</label>
              <input
                type="text"
                name="pin"
                value={form.pin}
                onChange={handleChange}
                placeholder="560100"
                className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl px-3 py-2 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
              />
              {errors.pin && <p className="text-[10px] text-red-500 mt-0.5">{errors.pin}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="isDefault"
              name="isDefault"
              checked={form.isDefault}
              onChange={handleChange}
              className="w-4 h-4 accent-[#5E6F52] rounded cursor-pointer"
            />
            <label htmlFor="isDefault" className="text-xs text-[#1F2933] cursor-pointer">
              Set as default delivery address
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-[#E6E4DF]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full border border-[#E6E4DF] text-xs font-semibold text-[#667085] hover:bg-[#F8F7F4]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-pill-primary px-6 py-2.5 text-xs shadow-xs"
            >
              Save Address
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
