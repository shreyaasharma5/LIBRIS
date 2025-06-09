import React from 'react';
import books from '../assets/books.png';

function SignUp() {
  return (
    <div className="flex h-screen bg-slate-900">
      
      <div className="w-1/2 flex justify-center items-center">
        <div className="bg-white p-8 pt-2 rounded-lg shadow-lg w-96">
         
          <div className="flex justify-center items-center mb-4">
            <img className="h-18" src={books} alt="Books" />
            <h1 className="text-2xl font-semibold text-gray-800">Digi-Library</h1>
          </div>

          
          <form>
            
            <input
              type="text"
              placeholder="Enter Name"
              className="w-full p-3 mb-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
            
            <input
              type="email"
              placeholder="Enter Email"
              className="w-full p-3 mb-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
            
            <input
              type="password"
              placeholder="Enter Password"
              className="w-full p-3 mb-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
            
            <button
              type="submit"
              className="w-full  bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition duration-300"
            >
              Sign Up
            </button>
          </form>

          
          <p className="text-sm text-gray-600 mt-4 text-center">
            Already have an account?{' '}
            <a href="/" className="text-blue-500 hover:underline">
              Login
            </a>
          </p>
        </div>
      </div>

      
      <div className="w-1/2 hidden md:block">
        <img
          className="h-full w-full object-cover"
          src="https://res.cloudinary.com/dvau3pvl9/image/upload/v1742574330/pexels-rickyrecap-1907785_usyzqd.jpg"
          alt="Background"
        />
      </div>
    </div>
  );
}

export default SignUp;
