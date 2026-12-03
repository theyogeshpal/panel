<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AwardingBodyOrganizationController extends Controller
{

    public function index()
    {
        $awarding_body_organizations = DB::table('awarding_body_organizations')->orderBy('awarding_body_organizations.id', 'DESC')->get();


        return view('award-master.awarding-body-organization.index', compact('awarding_body_organizations'));
    }


    public function store(Request $request)
    {
        // dd($request->all());
        // Validate the input
        $request->validate([
            'name' => 'required',
           

        ]);

        DB::table('awarding_body_organizations')->insert([
            'name' => $request->name,
            'created_at' => now(),
            'updated_at' => now(),
        ]);


        return redirect()->route('award.master.awarding_body_organization.index')->with('success', 'Awarding Body/Organization added successfully.');
    }
    public function edit($id)
    {

        $awarding_body_organization = DB::table('awarding_body_organizations')->where('id', $id)->first();


        return view('award-master.awarding-body-organization.edit', compact('awarding_body_organization'));
    }
    public function update(Request $request, $id)
    {
        // dd($request->all(),$id);
        // Validate the input
        $request->validate([
            'name' => 'required',
        ]);


        // Update the Indent Book record
        DB::table('awarding_body_organizations')->where('id', $id)->update([
            'name' => $request->name,
            'updated_at' => now(),
        ]);


        return redirect()->route('award.master.awarding_body_organization.index')->with('success', 'Awarding Body/Organization updated successfully.');
    }

    public function destroy($id)
    {
        DB::beginTransaction();

        try {
            DB::table('awarding_body_organizations')->where('id', $id)->delete();

            DB::commit();

            return redirect()->route('award.master.awarding_body_organization.index')->with('success', 'Awarding Body/Organization deleted successfully.');
        } catch (\Exception $e) {
            DB::rollBack();

            return redirect()->route('award.master.awarding_body_organization.index')->with('error', 'Failed to delete Awarding Body/Organization.');
        }
    }


}
