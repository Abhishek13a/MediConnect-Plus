import { GoogleGenAI, Type } from "@google/genai";
import { Doctor, BloodDrive, BloodInventory } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const generateDoctors = async (specialty: string): Promise<Doctor[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Generate a list of 5 fictional doctors specializing in ${specialty} practicing in Kanpur, India. Provide authentic-sounding Indian names. Include their name, common Indian medical qualifications (e.g., MD, MBBS, DNB), a list of 3 available time slots for tomorrow, and a fictional consultation fee in INR.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING, description: "A unique ID for the doctor." },
              name: { type: Type.STRING, description: "Doctor's full name." },
              specialization: { type: Type.STRING },
              qualifications: { type: Type.STRING },
              availability: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              consultationFee: { type: Type.NUMBER, description: "Consultation fee in INR." },
            },
            required: ["id", "name", "specialization", "qualifications", "availability", "consultationFee"],
          },
        },
      },
    });

    const parsedResponse = JSON.parse(response.text);
    return parsedResponse as Doctor[];
  } catch (error) {
    console.error("Error generating doctors:", error);
    return [];
  }
};

export const generateBloodDrives = async (): Promise<BloodDrive[]> => {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Generate a list of 3 fictional upcoming blood donation drives. Include a creative name, location, date, start time, end time, and number of available slots.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING, description: "A unique ID for the drive." },
                name: { type: Type.STRING },
                location: { type: Type.STRING },
                date: { type: Type.STRING },
                startTime: { type: Type.STRING },
                endTime: { type: Type.STRING },
                slotsAvailable: { type: Type.INTEGER },
              },
              required: ["id", "name", "location", "date", "startTime", "endTime", "slotsAvailable"],
            },
          },
        },
      });
  
      const parsedResponse = JSON.parse(response.text);
      return parsedResponse as BloodDrive[];
    } catch (error) {
      console.error("Error generating blood drives:", error);
      return [];
    }
  };

export const generatePrescriptionText = async (patientName: string, doctorName: string, diagnosis: string): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Generate a brief, fictional medical prescription for a patient named ${patientName} from Dr. ${doctorName}. The diagnosis is a ${diagnosis}. Include medication, dosage, and advice. Keep it under 100 words.`
        });
        return response.text;
    } catch (error) {
        console.error("Error generating prescription text:", error);
        return "Could not generate prescription. Please try again.";
    }
}

export const generateBloodInventory = async (): Promise<BloodInventory[]> => {
    // This is mocked as Gemini might not give consistent simple JSON for this
    return Promise.resolve([
        { bloodType: 'A+', units: 50 },
        { bloodType: 'A-', units: 25 },
        { bloodType: 'B+', units: 40 },
        { bloodType: 'B-', units: 15 },
        { bloodType: 'AB+', units: 10 },
        { bloodType: 'AB-', units: 5 },
        { bloodType: 'O+', units: 80 },
        { bloodType: 'O-', units: 30 },
    ]);
}