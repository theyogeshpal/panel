<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\QualificationEducationLevel;
use App\Models\QualificationSkill;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class EditProfileController extends Controller
{
    /**
     * Show the edit profile form.
     */
    public function index()
    {
        return view('edit-profile.index');
    }
    public function edit_profile()
    {
        if(auth()->user()->role_users_id != 1){
            $employee = Employee::with(['namePrefix', 'user', 'designation', 'department', 'college'])->where('id', auth()->user()->id)->first();
        } else {
            $employee = null;
        }
        $education_levels = QualificationEducationLevel::select('id', 'name')->orderBy('name', 'asc')->get();
        $general_skills = QualificationSkill::select('id', 'name')->orderBy('name', 'asc')->get();
        return view('edit-profile.edit_profile', compact('employee','education_levels','general_skills'));
    }
}
