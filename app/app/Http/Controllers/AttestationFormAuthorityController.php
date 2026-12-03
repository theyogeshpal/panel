<?php

namespace App\Http\Controllers;


use Illuminate\Support\Facades\DB;

class AttestationFormAuthorityController extends Controller
{
    public function index()
    {
        $schedule_count = DB::table('attestation_form_schedule')->count();
        $employee_approval = DB::table('attestation_form_approval_authority')->count();

        return view('attestation-form-authority.index', compact('schedule_count','employee_approval'));
    }

}
